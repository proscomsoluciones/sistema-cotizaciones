<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Período de IVA (mes de factura). El F29 vence el día 20 del mes siguiente,
 * más los meses de postergación que se hayan pedido al SII.
 *
 * @property int $id
 * @property int $year
 * @property int $month
 * @property int $postponed_months
 * @property CarbonImmutable|null $paid_at
 */
class TaxPeriod extends Model
{
    public const DUE_DAY = 20;

    public const MAX_POSTPONED_MONTHS = 2;

    protected $fillable = ['year', 'month', 'postponed_months', 'paid_at'];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'month' => 'integer',
            'postponed_months' => 'integer',
            'paid_at' => 'date:Y-m-d',
        ];
    }

    /**
     * Fecha de vencimiento del F29 de un mes de factura.
     */
    public static function dueDate(int $year, int $month, int $postponedMonths = 0): Carbon
    {
        return Carbon::create($year, $month, 1)
            ->addMonthsNoOverflow(1 + $postponedMonths)
            ->day(self::DUE_DAY);
    }
}
