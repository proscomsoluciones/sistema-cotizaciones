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
 * Resumen de neto e IVA de los pagos recibidos, por mes, para saber cuánto
 * queda para la empresa y cuánto IVA hay que declarar en el F29.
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
        // month = 0 muestra el detalle de todo el año
        $month = $request->has('month') ? max(0, min(12, $request->integer('month'))) : ($year === $today->year ? $today->month : 0);

        $payments = ContractPayment::query()
            ->with(['contract.client', 'contract.quotation'])
            ->where('status', PaymentStatus::Paid)
            ->whereYear('paid_at', $year)
            ->orderBy('paid_at')
            ->orderBy('id')
            ->get()
            ->map(function (ContractPayment $payment) {
                $amounts = TaxBreakdown::forPayment($payment);

                return [
                    'id' => $payment->id,
                    'paid_at' => $payment->paid_at?->toDateString(),
                    'month' => $payment->paid_at?->month,
                    'label' => $payment->label,
                    'payment_method' => $payment->payment_method,
                    'client' => $payment->contract?->client?->name,
                    'contract_id' => $payment->contract?->id,
                    'contract_number' => $payment->contract?->contract_number,
                    'quotation_id' => $payment->contract?->quotation?->id,
                    'quotation_folio' => $payment->contract?->quotation?->folio,
                    ...$amounts,
                ];
            });

        $months = collect(self::MONTHS)->map(function (string $label, int $number) use ($payments) {
            $rows = $payments->where('month', $number);

            return [
                'month' => $number,
                'label' => $label,
                'count' => $rows->count(),
                'total' => $rows->sum('total'),
                'net' => $rows->sum('net'),
                'tax' => $rows->sum('tax'),
            ];
        })->values();

        $paidYears = ContractPayment::query()
            ->where('status', PaymentStatus::Paid)
            ->whereNotNull('paid_at')
            ->pluck('paid_at')
            ->map(fn ($date) => Carbon::parse($date)->year);

        return Inertia::render('iva/index', [
            'year' => $year,
            'month' => $month,
            'years' => $paidYears->push($today->year)->unique()->sortDesc()->values(),
            'months' => $months,
            'totals' => [
                'count' => $payments->count(),
                'total' => $payments->sum('total'),
                'net' => $payments->sum('net'),
                'tax' => $payments->sum('tax'),
            ],
            'payments' => ($month ? $payments->where('month', $month) : $payments)->values(),
        ]);
    }
}
