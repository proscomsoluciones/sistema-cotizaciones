<?php

namespace App\Models;

use App\Enums\ProductCategory;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property ProductCategory|null $category
 * @property string $type
 * @property string|null $description
 * @property string $unit_price
 * @property string $unit
 * @property bool $recurring
 * @property string|null $sku
 * @property bool $active
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Collection<int, QuotationItem> $quotationItems
 */
class Product extends Model
{
    protected $fillable = [
        'name',
        'category',
        'type',
        'description',
        'unit_price',
        'unit',
        'recurring',
        'sku',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'unit_price' => 'decimal:2',
            'active' => 'boolean',
            'recurring' => 'boolean',
            'category' => ProductCategory::class,
        ];
    }

    /**
     * Líneas de cotización que usan este producto.
     *
     * @return HasMany<QuotationItem, $this>
     */
    public function quotationItems(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }
}
