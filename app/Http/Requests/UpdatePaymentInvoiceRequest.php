<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePaymentInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'invoice_number' => ['nullable', 'string', 'max:50'],
            // Sin fecha se quita la factura del pago
            'invoice_date' => ['nullable', 'date', 'required_with:invoice_number'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'invoice_number' => 'número de factura',
            'invoice_date' => 'fecha de factura',
        ];
    }
}
