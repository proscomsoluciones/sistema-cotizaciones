<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $quotation_id
 * @property int|null $product_id
 * @property string|null $title
 * @property string $description
 * @property string|null $duration
 * @property string $quantity
 * @property string|float|int $unit_price
 * @property string|float|int $subtotal
 * @property string|float|int $tax_amount
 * @property string|float|int $total
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Quotation $quotation
 * @property-read Product|null $product
 */
class QuotationItem extends Model
{
    protected $fillable = [
        'quotation_id',
        'product_id',
        'title',
        'description',
        'duration',
        'quantity',
        'unit_price',
        'subtotal',
        'tax_amount',
        'total',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:2',
            'unit_price' => 'decimal:2',
            'subtotal' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    /**
     * @return BelongsTo<Quotation, $this>
     */
    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Calcula neto (subtotal), IVA y total de la línea a partir de cantidad × precio.
     */
    public function computeAmounts(float $taxRate, bool $pricesIncludeTax): void
    {
        $amounts = Quotation::taxBreakdown((float) $this->quantity * (float) $this->unit_price, $taxRate, $pricesIncludeTax);

        $this->subtotal = $amounts['net'];
        $this->tax_amount = $amounts['tax'];
        $this->total = $amounts['total'];
    }
}
