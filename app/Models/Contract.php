<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $quotation_id
 * @property int $client_id
 * @property string $contract_number
 * @property CarbonImmutable $start_date
 * @property CarbonImmutable|null $end_date
 * @property string $total_amount
 * @property string $terms
 * @property string|null $pdf_path
 * @property CarbonImmutable|null $generated_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read float $paid_total
 * @property-read float $pending_total
 * @property-read Quotation $quotation
 * @property-read Client $client
 * @property-read Collection<int, ContractPayment> $payments
 */
class Contract extends Model
{
    protected $appends = ['paid_total', 'pending_total'];

    protected $fillable = [
        'quotation_id',
        'client_id',
        'contract_number',
        'start_date',
        'end_date',
        'total_amount',
        'terms',
        'pdf_path',
        'generated_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'total_amount' => 'decimal:2',
            'generated_at' => 'datetime',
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
     * @return BelongsTo<Client, $this>
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /**
     * @return HasMany<ContractPayment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(ContractPayment::class)->orderBy('order')->orderBy('id');
    }

    /**
     * @return Attribute<float, never>
     */
    protected function paidTotal(): Attribute
    {
        return Attribute::make(
            get: fn (): float => (float) $this->payments
                ->where('status', PaymentStatus::Paid)
                ->sum(fn (ContractPayment $payment) => $payment->paid_amount ?? $payment->amount),
        );
    }

    /**
     * @return Attribute<float, never>
     */
    protected function pendingTotal(): Attribute
    {
        return Attribute::make(
            get: fn (): float => (float) $this->payments
                ->where('status', PaymentStatus::Pending)
                ->sum(fn (ContractPayment $payment) => (float) $payment->amount),
        );
    }

    public static function nextContractNumber(): string
    {
        $last = static::query()->orderByDesc('id')->first();
        $number = $last ? ((int) substr($last->contract_number, 4)) + 1 : 1;

        return 'CON-'.str_pad((string) $number, 4, '0', STR_PAD_LEFT);
    }
}
