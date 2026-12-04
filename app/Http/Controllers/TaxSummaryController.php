<?php

namespace App\Http\Controllers;

use App\Models\ContractPayment;
use App\Models\TaxPeriod;
use App\Services\F29Calendar;
use App\Services\TaxBreakdown;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Neto e IVA por mes de factura: el IVA se paga en el F29 el día 20 del mes
 * siguiente al de emisión de la factura, salvo que ese mes se haya postergado
 * (1 o 2 meses). Solo cuenta lo facturado: los pagos sin factura no se toman en cuenta.
 * Cada mes puede marcarse como pagado (fecha de pago del F29).
 */
class TaxSummaryController extends Controller
{
    public function __construct(private readonly F29Calendar $calendar) {}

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

        $periods = TaxPeriod::query()->where('year', $year)->get()->keyBy('month');

        $months = collect(F29Calendar::MONTHS)->map(function (string $label, int $number) use ($invoiced, $year, $periods, $today) {
            $rows = $invoiced->where('month', $number);
            $period = $periods->get($number);
            $postponedMonths = (int) $period?->postponed_months;
            $due = TaxPeriod::dueDate($year, $number, $postponedMonths);

            return [
                'month' => $number,
                'label' => $label,
                'count' => $rows->count(),
                'total' => $rows->sum('total'),
                'net' => $rows->sum('net'),
                'tax' => $rows->sum('tax'),
                'postponed_months' => $postponedMonths,
                'f29_due' => $due->toDateString(),
                'f29_paid_at' => $period?->paid_at?->toDateString(),
                'f29_status' => $this->status($rows->count(), $period?->paid_at !== null, $due, $today),
                'days_left' => (int) $today->diffInDays($due, false),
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
            'nextF29' => $this->calendar->next($today),
            'year' => $year,
            'month' => $month,
            'years' => $years,
            'months' => $months,
            'totals' => [
                'count' => $invoiced->count(),
                'total' => $invoiced->sum('total'),
                'net' => $invoiced->sum('net'),
                'tax' => $invoiced->sum('tax'),
                'tax_paid' => $months->where('f29_status', 'paid')->sum('tax'),
                'tax_pending' => $months->whereIn('f29_status', ['pending', 'overdue'])->sum('tax'),
            ],
            'overdue' => $this->calendar->overdue($today),
            'payments' => ($month ? $invoiced->where('month', $month) : $invoiced)->values(),
        ]);
    }

    /**
     * Ajusta un mes de IVA: postergación del F29 (0 a 2 meses) y fecha en que se pagó.
     */
    public function updatePeriod(Request $request, int $year, int $month): RedirectResponse
    {
        abort_unless($year >= 2000 && $year <= 2100 && $month >= 1 && $month <= 12, 404);

        $data = $request->validate([
            'postponed_months' => ['required', 'integer', 'min:0', 'max:'.TaxPeriod::MAX_POSTPONED_MONTHS],
            'paid_at' => ['nullable', 'date'],
        ]);

        TaxPeriod::updateOrCreate(['year' => $year, 'month' => $month], [
            'postponed_months' => $data['postponed_months'],
            'paid_at' => $data['paid_at'] ?? null,
        ]);

        $label = F29Calendar::MONTHS[$month]." {$year}";
        $message = isset($data['paid_at'])
            ? "F29 de {$label} marcado como pagado."
            : "IVA de {$label}: vence el ".TaxPeriod::dueDate($year, $month, $data['postponed_months'])->format('d-m-Y').'.';
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }

    /**
     * Estado del F29 de un mes: sin facturas (null), pagado, vencido o pendiente.
     */
    private function status(int $count, bool $paid, Carbon $due, Carbon $today): ?string
    {
        return match (true) {
            $count === 0 => null,
            $paid => 'paid',
            $due->lt($today) => 'overdue',
            default => 'pending',
        };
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
            'client' => $contract->client->name,
            'contract_id' => $contract->id,
            'contract_number' => $contract->contract_number,
            'quotation_folio' => $contract->quotation->folio,
            ...TaxBreakdown::forPayment($payment),
        ];
    }
}
