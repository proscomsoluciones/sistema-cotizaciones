<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Enums\QuotationStatus;
use App\Models\Contract;
use App\Models\ContractPayment;
use App\Models\Quotation;
use App\Services\F29Calendar;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(F29Calendar $calendar): Response
    {
        $today = Carbon::today();
        $lastMonth = $today->copy()->subMonthNoOverflow();

        $pending = ContractPayment::query()->where('status', PaymentStatus::Pending);
        $overdue = (clone $pending)->whereNotNull('due_date')->where('due_date', '<', $today->toDateString());
        $sent = Quotation::query()->where('status', QuotationStatus::Sent);

        $approvedQuery = Quotation::query()->where('status', QuotationStatus::Approved);
        $approvedCount = (clone $approvedQuery)->count();
        $approvedTotalValue = (float) (clone $approvedQuery)->sum('total');
        $totalQuotations = Quotation::query()->count();
        $closedOrSentCount = Quotation::query()
            ->whereIn('status', [
                QuotationStatus::Sent,
                QuotationStatus::Approved,
                QuotationStatus::Rejected,
                QuotationStatus::Expired,
            ])
            ->count();

        $conversionRate = $closedOrSentCount > 0
            ? round(($approvedCount / $closedOrSentCount) * 100, 1)
            : 0.0;
        $averageTicket = $approvedCount > 0
            ? round($approvedTotalValue / $approvedCount)
            : 0.0;

        return Inertia::render('dashboard', [
            'stats' => [
                'pending' => (clone $sent)->count(),
                'approvedThisMonth' => (clone $approvedQuery)
                    ->whereMonth('approved_at', $today->month)
                    ->whereYear('approved_at', $today->year)
                    ->count(),
                'contractsTotal' => Contract::query()->count(),
                'approvedTotalValue' => $approvedTotalValue,
            ],
            // Indicadores de dinero: los mismos criterios que la pantalla de Pagos
            'kpis' => [
                'collectedThisMonth' => $this->collectedIn($today),
                'collectedLastMonth' => $this->collectedIn($lastMonth),
                'receivable' => (float) (clone $pending)->sum('amount'),
                'receivableCount' => (clone $pending)->count(),
                'overdueAmount' => (float) (clone $overdue)->sum('amount'),
                'overdueCount' => (clone $overdue)->count(),
                'sentValue' => (float) (clone $sent)->sum('total'),
                'nextF29' => $calendar->next($today),
                'overdueF29Count' => count($calendar->overdue($today)),
                'conversionRate' => $conversionRate,
                'averageTicket' => $averageTicket,
                'approvedCount' => $approvedCount,
                'totalQuotations' => $totalQuotations,
                'monthlyRevenue' => $this->monthlyRevenue($today),
                'statusBreakdown' => $this->statusBreakdown(),
            ],
            'recentQuotations' => Quotation::query()
                ->with('client')
                ->latest('issue_date')
                ->limit(5)
                ->get(),
        ]);
    }

    /**
     * Total cobrado en el mes de la fecha dada.
     */
    private function collectedIn(Carbon $date): float
    {
        return (float) ContractPayment::query()
            ->where('status', PaymentStatus::Paid)
            ->whereYear('paid_at', $date->year)
            ->whereMonth('paid_at', $date->month)
            ->sum('paid_amount');
    }

    /**
     * Comparativa de los últimos 6 meses: monto aprobado vs cobrado.
     *
     * @return list<array{label: string, collected: float, approved: float}>
     */
    private function monthlyRevenue(Carbon $today): array
    {
        return array_values(collect(range(5, 0))
            ->map(function (int $monthsBack) use ($today) {
                $monthDate = $today->copy()->startOfMonth()->subMonthsNoOverflow($monthsBack);

                return [
                    'label' => mb_substr(F29Calendar::MONTHS[$monthDate->month], 0, 3),
                    'collected' => $this->collectedIn($monthDate),
                    'approved' => (float) Quotation::query()
                        ->where('status', QuotationStatus::Approved)
                        ->whereYear('issue_date', $monthDate->year)
                        ->whereMonth('issue_date', $monthDate->month)
                        ->sum('total'),
                ];
            })
            ->all());
    }

    /**
     * Conteo de cotizaciones agrupado por estado para el embudo comercial.
     *
     * @return list<array{status: string, label: string, count: int}>
     */
    private function statusBreakdown(): array
    {
        $counts = Quotation::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        return array_values(collect([
            QuotationStatus::Approved,
            QuotationStatus::Sent,
            QuotationStatus::Draft,
            QuotationStatus::Expired,
            QuotationStatus::Rejected,
        ])
            ->map(fn (QuotationStatus $status) => [
                'status' => $status->value,
                'label' => $status->label(),
                'count' => (int) ($counts[$status->value] ?? 0),
            ])
            ->all());
    }
}
