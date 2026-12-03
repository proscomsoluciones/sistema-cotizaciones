<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Models\ContractPayment;
use App\Services\TaxBreakdown;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Neto e IVA por mes de factura: el IVA se declara y paga en el F29 del mes
 * siguiente al de emisión de la factura. Los pagos cobrados que aún no tienen
 * factura registrada se listan aparte para no olvidarlos.
 */
class TaxSummaryController extends Controller
{
    private const MONTHS = [
        1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril', 5 => 'Mayo', 6 => 'Junio',
        7 => 'Julio', 8 => 'Agosto', 9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
    ];

    /** Día del mes siguiente en que vence el F29 (contribuyentes con factura electrónica). */
    public const F29_DUE_DAY = 20;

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

        $withoutInvoice = ContractPayment::query()
            ->with(['contract.client', 'contract.quotation'])
            ->where('status', PaymentStatus::Paid)
            ->whereNull('invoice_date')
            ->orderBy('paid_at')
            ->orderBy('id')
            ->get()
            ->map(fn (ContractPayment $payment) => $this->row($payment));

        $months = collect(self::MONTHS)->map(function (string $label, int $number) use ($invoiced, $year) {
            $rows = $invoiced->where('month', $number);

            return [
                'month' => $number,
                'label' => $label,
                'count' => $rows->count(),
                'total' => $rows->sum('total'),
                'net' => $rows->sum('net'),
                'tax' => $rows->sum('tax'),
                // F29 del período: vence el día 20 del mes siguiente
                'f29_due' => Carbon::create($year, $number, 1)->addMonthNoOverflow()->day(self::F29_DUE_DAY)->toDateString(),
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
            'withoutInvoice' => $withoutInvoice->values(),
        ]);
    }

    /**
     * Próximo F29 a pagar: hasta el día 20 se paga el IVA de las facturas del mes
     * anterior; pasado el 20, el próximo es el del mes en curso (se paga el 20 del siguiente).
     *
     * @return array<string, mixed>
     */
    private function nextF29(Carbon $today): array
    {
        $period = $today->day <= self::F29_DUE_DAY
            ? $today->copy()->startOfMonth()->subMonthNoOverflow()
            : $today->copy()->startOfMonth();

        $rows = ContractPayment::query()
            ->with('contract.quotation')
            ->whereYear('invoice_date', $period->year)
            ->whereMonth('invoice_date', $period->month)
            ->get()
            ->map(fn (ContractPayment $payment) => TaxBreakdown::forPayment($payment));

        $due = $period->copy()->addMonthNoOverflow()->day(self::F29_DUE_DAY);

        return [
            'period_label' => self::MONTHS[$period->month].' '.$period->year,
            'period_year' => $period->year,
            'period_month' => $period->month,
            'due_date' => $due->toDateString(),
            'days_left' => (int) $today->diffInDays($due, false),
            'count' => $rows->count(),
            'total' => $rows->sum('total'),
            'net' => $rows->sum('net'),
            'tax' => $rows->sum('tax'),
        ];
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
