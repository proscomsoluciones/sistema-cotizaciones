<?php

namespace App\Services;

class PaymentPlanBuilder
{
    public const TEMPLATES = ['50_50', '25_75', 'installments'];

    /**
     * @return array<int, array{label: string, percentage: float|int|null, amount: float}>
     */
    public function build(float $total, string $template, ?int $installmentsCount = null): array
    {
        return match ($template) {
            '50_50' => $this->splitByPercentages($total, [50, 50], ['Anticipo (50%)', 'Pago final (50%)']),
            '25_75' => $this->splitByPercentages($total, [25, 75], ['Anticipo (25%)', 'Pago final (75%)']),
            'installments' => $this->splitIntoInstallments($total, max(2, (int) $installmentsCount)),
            default => throw new \InvalidArgumentException("Forma de pago desconocida: {$template}"),
        };
    }

    /**
     * Descripción corta para mostrar en la cotización, ej. "50% Inicio / 50% Contra Entrega".
     */
    public static function label(?string $template, ?int $installmentsCount = null): ?string
    {
        return match ($template) {
            '50_50' => '50% inicio / 50% contra entrega',
            '25_75' => '25% inicio / 75% contra entrega',
            'installments' => ($installmentsCount ?? 2).' cuotas iguales',
            default => null,
        };
    }

    /**
     * @param  array<int, float|int>  $percentages
     * @param  array<int, string>  $labels
     * @return array<int, array{label: string, percentage: float|int, amount: float}>
     */
    private function splitByPercentages(float $total, array $percentages, array $labels): array
    {
        $rows = [];
        $allocated = 0.0;

        foreach ($percentages as $index => $percentage) {
            $isLast = $index === count($percentages) - 1;
            $amount = $isLast ? round($total - $allocated) : round($total * $percentage / 100);
            $allocated += $amount;

            $rows[] = ['label' => $labels[$index], 'percentage' => $percentage, 'amount' => $amount];
        }

        return $rows;
    }

    /**
     * @return array<int, array{label: string, percentage: null, amount: float}>
     */
    private function splitIntoInstallments(float $total, int $count): array
    {
        $base = floor($total / $count); // CLP: montos en pesos enteros
        $rows = [];
        $allocated = 0.0;

        for ($i = 1; $i <= $count; $i++) {
            $amount = $i === $count ? round($total - $allocated) : $base;
            $allocated += $amount;

            $rows[] = ['label' => "Cuota {$i}/{$count}", 'percentage' => null, 'amount' => $amount];
        }

        return $rows;
    }
}
