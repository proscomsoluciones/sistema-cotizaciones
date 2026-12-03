<?php

namespace App\Http\Controllers;

use App\Models\ContractPayment;
use App\Models\TaxPeriod;
use App\Services\TaxBreakdown;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Neto e IVA por mes de factura: el IVA se paga en el F29 el día 20 del mes
 * siguiente al de emisión de la factura, salvo que ese mes se haya postergado
 * (1 o 2 meses). Solo cuenta lo facturado: los pagos sin factura no se toman en cuenta.
 */
class TaxSummaryController extends Controller
{
    private const MONTHS = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril', 5 => 'Mayo', 6 => 'Junio',
        7 => 'Julio', 8 => 'Agosto', 9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    public function index(Request $request): Response
    {
        $today = Carbon::today();
        $year = $request->integer('year') ?: $today->year;
        // Por defecto (month = 0) se ve el detalle de todas las facturas del año, agrupadas por mes
        $month = max(0, min(12, $request->integer('month')));

        $invoiced = ContractPayment::query()
            ->with(['contract.client', 'contract.quotation'])
            ->whereYear('invoice_date', $year)
            ->orderBy('invoice_date')
            ->orderBy('id')
            ->get()
            ->map(fn (ContractPayment $payment) => $this->row($payment));

        $postponed = TaxPeriod::query()->where('year', $year)->pluck('postponed_months', 'month');

        $months = collect(self::MONTHS)->map(function (string $label, int $number) use ($invoiced, $year, $postponed) {
            $rows = $invoiced->where('month', $number);
            $postponedMonths = (int) ($postponed[$number] ?? 0);

            return [
                'month' => $number,
                'label' => $label,
                'count' => $rows->count(),
                'total' => $rows->sum('total'),
                'net' => $rows->sum('net'),
                'tax' => $rows->sum('tax'),
                'postponed_months' => $postponedMonths,
                'f29_due' => TaxPeriod::dueDate($year, $number, $postponedMonths)->toDateString(),
            ];
        })->values();

        $years = ContractPayment::query()
            ->whereNotNull('invoice_date')
            ->pluck('invoice_date')
            ->map(fn ($date) => Carbon::parse($date)->year)
            ->push($today->year)
            ->unique()
            ->sortDesc()
            ->values();

        return Inertia::render('iva/index', [
            'nextF29' => $this->nextF29($today),
            'year' => $year,
            'month' => $month,
            'years' => $years,
            'months' => $months,
            'totals' => [
                'count' => $invoiced->count(),
                'total' => $invoiced->sum('total'),
                'net' => $invoiced->sum('net'),
                'tax' => $invoiced->sum('tax'),
            ],
            'payments' => ($month ? $invoiced->where('month', $month) : $invoiced)->values(),
        ]);
    }

    /**
     * Posterga (o deja sin postergar) el pago del IVA de un mes de factura.
     */
    public function postpone(Request $request, int $year, int $month): RedirectResponse
    {
        abort_unless($year >= 2000 && $year <= 2100 && $month >= 1 && $month <= 12, 404);

        $data = $request->validate([
            'postponed_months' => ['required', 'integer', 'min:0', 'max:'.TaxPeriod::MAX_POSTPONED_MONTHS],
        ]);

        TaxPeriod::updateOrCreate(['year' => $year, 'month' => $month], ['postponed_months' => $data['postponed_months']]);

        $due = TaxPeriod::dueDate($year, $month, $data['postponed_months'])->format('d-m-Y');
        Inertia::flash('toast', ['type' => 'success', 'message' => 'IVA de '.self::MONTHS[$month]." {$year}: vence el {$due}."]);

        return back();
    }

    /**
     * Próximo F29: la fecha de vencimiento más cercana (desde hoy) y todo el IVA que
     * vence ese día. Puede juntar más de un mes cuando hay meses postergados
     * (ej. octubre postergado 2 meses vence junto con diciembre, el 20 de enero).
     *
     * @return array<string, mixed>
     */
    private function nextF29(Carbon $today): array
    {
        // Meses que todavía pueden vencer desde hoy: el actual y los anteriores que alcanzan con la postergación
        $candidates = collect(range(TaxPeriod::MAX_POSTPONED_MONTHS + 1, 0))
            ->map(fn (int $back) => $today->copy()->startOfMonth()->subMonthsNoOverflow($back))
            ->map(function (Carbon $period) {
                $postponedMonths = (int) TaxPeriod::query()
                    ->where('year', $period->year)->where('month', $period->month)
                    ->value('postponed_months');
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
                ];
            })
            ->filter(fn (array $p) => $p['due']->gte($today));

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

    /**
     * @return array<string, mixed>
     */
    private function row(ContractPayment $payment): array
    {
        $contract = $payment->contract;

        return [
            'id' => $payment->id,
            'label' => $payment->label,
            'status' => $payment->status->value,
            'paid_at' => $payment->paid_at?->toDateString(),
            'payment_method' => $payment->payment_method,
            'invoice_number' => $payment->invoice_number,
            'invoice_date' => $payment->invoice_date?->toDateString(),
            'month' => $payment->invoice_date?->month,
            'client' => $contract?->client?->name,
            'contract_id' => $contract?->id,
            'contract_number' => $contract?->contract_number,
            'quotation_folio' => $contract?->quotation?->folio,
            ...TaxBreakdown::forPayment($payment),
        ];
    }
}
