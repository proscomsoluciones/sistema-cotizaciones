<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuotationItem extends Model
{
    use HasFactory;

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

    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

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
