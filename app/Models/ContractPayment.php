<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $contract_id
 * @property string $label
 * @property string|null $percentage
 * @property string $amount
 * @property CarbonImmutable|null $due_date
 * @property PaymentStatus $status
 * @property CarbonImmutable|null $paid_at
 * @property string|null $paid_amount
 * @property string|null $invoice_number
 * @property CarbonImmutable|null $invoice_date
 * @property string|null $payment_method
 * @property string|null $notes
 * @property int $order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read bool $is_overdue
 * @property-read Contract $contract
 */
class ContractPayment extends Model
{
    protected $appends = ['is_overdue'];

    protected $fillable = [
        'contract_id',
        'label',
        'percentage',
        'amount',
        'due_date',
        'status',
        'paid_at',
        'paid_amount',
        'invoice_number',
        'invoice_date',
        'payment_method',
        'notes',
        'order',
    ];

    protected function casts(): array
    {
        return [
            'status' => PaymentStatus::class,
            'percentage' => 'decimal:2',
            'amount' => 'decimal:2',
            'paid_amount' => 'decimal:2',
            'due_date' => 'date:Y-m-d',
            'paid_at' => 'date:Y-m-d',
            'invoice_date' => 'date:Y-m-d',
        ];
    }

    /**
     * @return BelongsTo<Contract, $this>
     */
    public function contract(): BelongsTo
    {
        return $this->belongsTo(Contract::class);
    }

    /**
     * @return Attribute<bool, never>
     */
    protected function isOverdue(): Attribute
    {
        return Attribute::make(
            get: fn (): bool => $this->status === PaymentStatus::Pending
                && $this->due_date !== null
                && $this->due_date->isPast(),
        );
    }
}
