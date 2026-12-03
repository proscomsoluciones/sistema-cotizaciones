<?php

use App\Enums\PaymentStatus;
use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Contract;
use App\Models\ContractPayment;
use App\Models\Quotation;
use App\Models\User;
use App\Services\ContractGenerator;
use App\Services\TaxBreakdown;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function contratoConCotizacion(float $subtotal, float $tax, float $total): Contract
{
    $client = Client::create(['name' => 'Empresa IVA SpA', 'email' => 'iva@test.cl']);

    $quotation = Quotation::create([
        'client_id' => $client->id,
        'status' => QuotationStatus::Approved,
        'issue_date' => '2026-09-01',
        'subtotal' => $subtotal,
        'tax_rate' => 19,
        'tax_amount' => $tax,
        'total' => $total,
    ]);

    return (new ContractGenerator)->generate($quotation);
}

function pago(Contract $contract, float $amount, ?string $paidAt): ContractPayment
{
    return ContractPayment::create([
        'contract_id' => $contract->id,
        'label' => 'Pago de prueba',
        'amount' => $amount,
        'status' => $paidAt ? PaymentStatus::Paid : PaymentStatus::Pending,
        'paid_at' => $paidAt,
        'paid_amount' => $paidAt ? $amount : null,
        'due_date' => $paidAt ?? '2026-12-20',
    ]);
}

test('separa un pago en neto e IVA según su cotización', function () {
    $contract = contratoConCotizacion(500000, 95000, 595000);

    expect(TaxBreakdown::forPayment(pago($contract, 297500, '2026-10-15')))
        ->toBe(['total' => 297500.0, 'net' => 250000.0, 'tax' => 47500.0]);
});

test('una cotización sin IVA deja todo el pago como neto', function () {
    $contract = contratoConCotizacion(300000, 0, 300000);

    expect(TaxBreakdown::forPayment(pago($contract, 150000, '2026-10-15')))
        ->toBe(['total' => 150000.0, 'net' => 150000.0, 'tax' => 0.0]);
});

test('la pantalla resume por mes solo los pagos recibidos', function () {
    $contract = contratoConCotizacion(500000, 95000, 595000);
    pago($contract, 297500, '2026-10-15');
    pago($contract, 119000, '2026-12-02');
    pago($contract, 178500, null); // pendiente: no cuenta

    $this->actingAs(User::factory()->create())
        ->get('/iva?year=2026&month=12')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('iva/index')
            ->where('year', 2026)
            ->where('month', 12)
            ->where('totals.count', 2)
            ->where('totals.total', 416500)
            ->where('totals.net', 350000)
            ->where('totals.tax', 66500)
            ->where('months.9.net', 250000) // octubre
            ->where('months.11.tax', 19000) // diciembre
            ->has('payments', 1)
            ->where('payments.0.net', 100000));
});

test('pide iniciar sesión', function () {
    $this->get('/iva')->assertRedirect('/login');
});
