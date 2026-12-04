<?php

namespace App\Models;

use App\Enums\QuotationStatus;
use App\Services\PaymentPlanBuilder;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $folio
 * @property int $client_id
 * @property string|null $title
 * @property string|null $introduction
 * @property string|null $technology
 * @property string|null $delivery_time
 * @property QuotationStatus $status
 * @property CarbonImmutable $issue_date
 * @property CarbonImmutable|null $valid_until
 * @property string|float $subtotal
 * @property string $tax_rate
 * @property string $pricing_mode
 * @property bool $prices_include_tax
 * @property string|null $global_price
 * @property string|null $payment_template
 * @property int|null $installments_count
 * @property array<int, mixed>|null $scope
 * @property array<int, mixed>|null $conditions
 * @property string|float $tax_amount
 * @property string|float $total
 * @property string|null $approval_token
 * @property CarbonImmutable|null $sent_at
 * @property CarbonImmutable|null $approved_at
 * @property CarbonImmutable|null $rejected_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Client $client
 * @property-read Collection<int, QuotationItem> $items
 * @property-read Contract|null $contract
 */
class Quotation extends Model
{
    public const PRICING_PER_ITEM = 'per_item';

    public const PRICING_GLOBAL = 'global';

    protected $fillable = [
        'folio',
        'client_id',
        'title',
        'introduction',
        'technology',
        'delivery_time',
        'status',
        'issue_date',
        'valid_until',
        'subtotal',
        'tax_rate',
        'pricing_mode',
        'prices_include_tax',
        'global_price',
        'payment_template',
        'installments_count',
        'scope',
        'conditions',
        'tax_amount',
        'total',
        'approval_token',
        'sent_at',
        'approved_at',
        'rejected_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => QuotationStatus::class,
            'issue_date' => 'date:Y-m-d',
            'valid_until' => 'date:Y-m-d',
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'prices_include_tax' => 'boolean',
            'global_price' => 'decimal:2',
            'installments_count' => 'integer',
            'scope' => 'array',
            'conditions' => 'array',
            'tax_amount' => 'decimal:2',
            'total' => 'decimal:2',
            'sent_at' => 'datetime',
            'approved_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Quotation $quotation) {
            $quotation->folio ??= static::nextFolio();
        });
    }

    public static function nextFolio(): string
    {
        $last = static::query()->orderByDesc('id')->first();
        $number = $last ? ((int) substr($last->folio, 4)) + 1 : 1;

        return 'COT-'.str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }

    /**
     * @return BelongsTo<Client, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /**
     * @return HasMany<QuotationItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }

    /**
     * @return HasOne<Contract, $this>
     */
    public function contract(): HasOne
    {
        return $this->hasOne(Contract::class);
    }

    /**
     * Separa un monto en neto, IVA y total (pesos enteros).
     *
     * @return array{net: float, tax: float, total: float}
     */
    public static function taxBreakdown(float $amount, float $taxRate, bool $includesTax): array
    {
        $rate = $taxRate / 100;

        if ($includesTax) {
            $total = round($amount);
            $net = round($total / (1 + $rate));

            return ['net' => $net, 'tax' => $total - $net, 'total' => $total];
        }

        $net = round($amount);
        $tax = round($net * $rate);

        return ['net' => $net, 'tax' => $tax, 'total' => $net + $tax];
    }

    public function isGlobalPricing(): bool
    {
        return $this->pricing_mode === self::PRICING_GLOBAL;
    }

    /**
     * Recalcula los montos de cada etapa y los totales de la cotización.
     * Las etapas deben estar cargadas en la relación `items`.
     */
    public function recalculateTotals(): void
    {
        $rate = (float) $this->tax_rate;
        $includesTax = (bool) $this->prices_include_tax;

        foreach ($this->items as $item) {
            if ($this->isGlobalPricing()) {
                $item->unit_price = 0;
            }

            $item->computeAmounts($rate, $includesTax);
            $item->save();
        }

        if ($this->isGlobalPricing()) {
            $amounts = self::taxBreakdown((float) $this->global_price, $rate, $includesTax);
        } else {
            $amounts = [
                'net' => $this->items->sum(fn (QuotationItem $item) => (float) $item->subtotal),
                'tax' => $this->items->sum(fn (QuotationItem $item) => (float) $item->tax_amount),
                'total' => $this->items->sum(fn (QuotationItem $item) => (float) $item->total),
            ];
        }

        $this->subtotal = $amounts['net'];
        $this->tax_amount = $amounts['tax'];
        $this->total = $amounts['total'];
    }

    /**
     * Cuotas de la forma de pago elegida, calculadas sobre el total.
     *
     * @return array<int, array{label: string, percentage: float|int|null, amount: float}>
     */
    public function paymentSchedule(): array
    {
        if (! $this->payment_template) {
            return [];
        }

        return app(PaymentPlanBuilder::class)->build((float) $this->total, $this->payment_template, $this->installments_count);
    }

    /**
     * Cuotas de la forma de pago con su neto e IVA. Cada cuota se separa con la tasa de
     * la cotización y la última absorbe el redondeo, así las sumas cuadran con los totales.
     *
     * @return list<array{number: int, label: string, percentage: float|int|null, net: float, tax: float, total: float}>
     */
    public function paymentScheduleBreakdown(): array
    {
        $schedule = array_values($this->paymentSchedule());
        $total = (float) $this->total;
        $net = (float) $this->subtotal;
        $rows = [];
        $allocatedNet = 0.0;

        foreach ($schedule as $index => $row) {
            $isLast = $index === count($schedule) - 1;
            $rowNet = $isLast || $total <= 0
                ? round($net - $allocatedNet)
                : round($net * $row['amount'] / $total);
            $allocatedNet += $rowNet;

            $rows[] = [
                'number' => $index + 1,
                'label' => $row['label'],
                'percentage' => $row['percentage'],
                'net' => $rowNet,
                'tax' => round($row['amount'] - $rowNet),
                'total' => (float) $row['amount'],
            ];
        }

        return $rows;
    }

    public function paymentLabel(): ?string
    {
        return PaymentPlanBuilder::label($this->payment_template, $this->installments_count);
    }

    public function validityDays(): ?int
    {
        return $this->valid_until ? (int) $this->issue_date->diffInDays($this->valid_until) : null;
    }

    public function displayTitle(): string
    {
        return $this->title ?: 'Cotización de servicios de desarrollo';
    }

    public function displayIntroduction(): string
    {
        return $this->introduction ?: sprintf(
            'Estimado equipo de %s, presentamos el detalle técnico y económico de nuestra propuesta%s.',
            $this->client->name,
            $this->title ? ' para '.$this->title : '',
        );
    }

    public function generateApprovalToken(): string
    {
        $this->approval_token = Str::random(48);

        return $this->approval_token;
    }
}
