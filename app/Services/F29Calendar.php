<?php

namespace App\Services;

use App\Models\ContractPayment;
use App\Models\TaxPeriod;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Calendario del F29: qué IVA vence próximamente y qué F29 vencieron sin pago registrado.
 * Lo usan la pantalla de IVA y el panel principal.
 */
class F29Calendar
{
    public const MONTHS = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril', 5 => 'Mayo', 6 => 'Junio',
        7 => 'Julio', 8 => 'Agosto', 9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    /**
     * Próximo F29: la fecha de vencimiento más cercana (desde hoy) y todo el IVA que
     * vence ese día. Puede juntar más de un mes cuando hay meses postergados
     * (ej. octubre postergado 2 meses vence junto con diciembre, el 20 de enero).
     *
     * @return array<string, mixed>
     */
    public function next(Carbon $today): ?array
    {
        // Meses que todavía pueden vencer desde hoy: el actual y los anteriores que alcanzan con la postergación
        $candidates = collect(range(TaxPeriod::MAX_POSTPONED_MONTHS + 1, 0))
            ->map(fn (int $back) => $today->copy()->startOfMonth()->subMonthsNoOverflow($back))
            ->map(function (Carbon $period) {
                $setting = TaxPeriod::query()->where('year', $period->year)->where('month', $period->month)->first();
                $postponedMonths = (int) $setting?->postponed_months;
                $rows = $this->taxFor($period);

                return [
                    'year' => $period->year,
                    'month' => $period->month,
                    'label' => self::MONTHS[$period->month].' '.$period->year,
                    'postponed_months' => $postponedMonths,
                    'due' => TaxPeriod::dueDate($period->year, $period->month, $postponedMonths),
                    'count' => $rows->count(),
                    'tax' => $rows->sum('tax'),
                    'net' => $rows->sum('net'),
                    'total' => $rows->sum('total'),
                    'paid' => $setting?->paid_at !== null,
                ];
            })
            // Lo que ya se pagó no se vuelve a mostrar como próximo pago
            ->filter(fn (array $p) => $p['due']->gte($today) && ! $p['paid']);

        if ($candidates->isEmpty()) {
            return null;
        }

        $due = $candidates->min('due');
        $periods = $candidates->filter(fn (array $p) => $p['due']->equalTo($due))->values();
        $first = $periods->firstWhere('count', '>', 0) ?? $periods->first();

        return [
            'due_date' => $due->toDateString(),
            'days_left' => (int) $today->diffInDays($due, false),
            'count' => $periods->sum('count'),
            'total' => $periods->sum('total'),
            'net' => $periods->sum('net'),
            'tax' => $periods->sum('tax'),
            'periods' => $periods->map(fn (array $p) => [
                'label' => $p['label'],
                'postponed_months' => $p['postponed_months'],
                'count' => $p['count'],
                'tax' => $p['tax'],
            ])->all(),
            'period_year' => $first['year'],
            'period_month' => $first['month'],
        ];
    }

    /**
     * Meses con IVA cuyo F29 ya venció y no tiene pago registrado (de cualquier año).
     *
     * @return list<array{year: int, month: int, label: string, tax: float, postponed_months: int, due_date: string}>
     */
    public function overdue(Carbon $today): array
    {
        $paidOrPostponed = TaxPeriod::query()->get()->keyBy(fn (TaxPeriod $p) => $p->year.'-'.$p->month);

        return array_values(ContractPayment::query()
            ->with('contract.quotation')
            ->whereNotNull('invoice_date')
            ->get()
            ->toBase()
            // La consulta ya excluye pagos sin factura; 'sin-fecha' solo cubre el tipo nullable
            ->groupBy(fn (ContractPayment $payment): string => $payment->invoice_date?->format('Y-n') ?? 'sin-fecha')
            ->except(['sin-fecha'])
            ->map(function (Collection $payments, string $key) use ($paidOrPostponed) {
                [$year, $month] = array_map('intval', explode('-', $key));
                $period = $paidOrPostponed->get("{$year}-{$month}");

                return [
                    'year' => $year,
                    'month' => $month,
                    'label' => self::MONTHS[$month].' '.$year,
                    'tax' => $payments->sum(fn (ContractPayment $payment) => TaxBreakdown::forPayment($payment)['tax']),
                    'postponed_months' => (int) $period?->postponed_months,
                    'due' => TaxPeriod::dueDate($year, $month, (int) $period?->postponed_months),
                    'paid' => $period?->paid_at !== null,
                ];
            })
            ->filter(fn (array $p) => ! $p['paid'] && $p['tax'] > 0 && $p['due']->lt($today))
            ->sortBy('due')
            ->map(fn (array $p) => [
                'year' => $p['year'],
                'month' => $p['month'],
                'label' => $p['label'],
                'tax' => (float) $p['tax'],
                'postponed_months' => $p['postponed_months'],
                'due_date' => $p['due']->toDateString(),
            ])
            ->all());
    }

    /**
     * Neto e IVA de cada factura emitida en un mes.
     *
     * @return Collection<int, array{total: float, net: float, tax: float}>
     */
    private function taxFor(Carbon $period): Collection
    {
        return ContractPayment::query()
            ->with('contract.quotation')
            ->whereYear('invoice_date', $period->year)
            ->whereMonth('invoice_date', $period->month)
            ->get()
            ->map(fn (ContractPayment $payment) => TaxBreakdown::forPayment($payment))
            ->toBase();
    }
}
