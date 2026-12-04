<?php

namespace App\Http\Requests;

use App\Models\Quotation;
use App\Services\PaymentPlanBuilder;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreQuotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'prices_include_tax' => $this->boolean('prices_include_tax'),
            'payment_template' => $this->input('payment_template') ?: null,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isGlobal = $this->input('pricing_mode') === Quotation::PRICING_GLOBAL;

        return [
            'client_id' => ['required', 'exists:clients,id'],
            'title' => ['nullable', 'string', 'max:255'],
            'introduction' => ['nullable', 'string', 'max:5000'],
            'technology' => ['nullable', 'string', 'max:255'],
            'delivery_time' => ['nullable', 'string', 'max:100'],
            'issue_date' => ['required', 'date'],
            'valid_until' => ['nullable', 'date', 'after_or_equal:issue_date'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'pricing_mode' => ['required', Rule::in([Quotation::PRICING_PER_ITEM, Quotation::PRICING_GLOBAL])],
            'prices_include_tax' => ['boolean'],
            'global_price' => [Rule::requiredIf($isGlobal), 'nullable', 'numeric', 'min:0'],
            'payment_template' => ['nullable', Rule::in(PaymentPlanBuilder::TEMPLATES)],
            'installments_count' => ['required_if:payment_template,installments', 'nullable', 'integer', 'min:2', 'max:24'],

            'scope' => ['nullable', 'array'],
            'scope.*.title' => ['required', 'string', 'max:255'],
            'scope.*.description' => ['nullable', 'string', 'max:3000'],

            'conditions' => ['nullable', 'array'],
            'conditions.*.title' => ['required', 'string', 'max:255'],
            'conditions.*.description' => ['nullable', 'string', 'max:3000'],

            'items' => [$isGlobal ? 'nullable' : 'required', 'array', $isGlobal ? 'min:0' : 'min:1'],
            'items.*.product_id' => ['nullable', 'exists:products,id'],
            'items.*.title' => ['nullable', 'string', 'max:255'],
            'items.*.description' => ['required', 'string', 'max:3000'],
            'items.*.duration' => ['nullable', 'string', 'max:100'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ];
    }

    public function attributes(): array
    {
        return [
            'scope.*.title' => 'título del alcance',
            'conditions.*.title' => 'título de la condición',
            'items.*.description' => 'entregables',
            'global_price' => 'monto total',
            'installments_count' => 'número de cuotas',
        ];
    }
}
