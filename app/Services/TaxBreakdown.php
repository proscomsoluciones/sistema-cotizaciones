<?php

namespace App\Services;

use App\Models\ContractPayment;

/**
 * Separa un pago recibido (monto con IVA incluido) en neto e IVA.
 *
 * Usa la proporción neto/IVA de la cotización del contrato, así cada pago respeta
 * cómo se cotizó (por ejemplo una cotización sin IVA queda con IVA 0). Si el pago
 * no tiene cotización asociada, se asume IVA del 19% incluido.
 */
class TaxBreakdown
{
    public const DEFAULT_TAX_RATE = 19.0;

    /**
     * @return array{total: float, net: float, tax: float}
     */
    public static function forPayment(ContractPayment $payment): array
    {
        $total = (float) ($payment->paid_amount ?? $payment->amount);
        $quotation = $payment->contract?->quotation;

        $quotationTotal = (float) ($quotation->total ?? 0);
        $quotationNet = (float) ($quotation->subtotal ?? 0);

        if ($quotationTotal > 0) {
            $net = round($total * $quotationNet / $quotationTotal);
        } else {
            $net = round($total / (1 + self::DEFAULT_TAX_RATE / 100));
        }

        return ['total' => $total, 'net' => $net, 'tax' => $total - $net];
    }
}
