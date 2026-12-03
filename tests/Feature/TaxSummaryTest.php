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
use Illuminate\Support\Carbon;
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

function pago(Contract $contract, float $amount, ?string $paidAt, ?string $invoiceDate = null, ?string $invoiceNumber = null): ContractPayment
{
    return ContractPayment::create([
        'contract_id' => $contract->id,
        'label' => 'Pago de prueba',
        'amount' => $amount,
        'status' => $paidAt ? PaymentStatus::Paid : PaymentStatus::Pending,
        'paid_at' => $paidAt,
        'paid_amount' => $paidAt ? $amount : null,
        'due_date' => $paidAt ?? '2026-12-20',
        'invoice_date' => $invoiceDate,
        'invoice_number' => $invoiceNumber,
    ]);
}

afterEach(fn () => Carbon::setTestNow());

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

test('agrupa el IVA por mes de factura y el F29 vence el 20 del mes siguiente', function () {
    $contract = contratoConCotizacion(500000, 95000, 595000);
    pago($contract, 297500, '2026-10-15', '2026-10-10', '101');   // factura de octubre, cobrada
    pago($contract, 119000, null, '2026-12-01', '102');           // factura de diciembre, por cobrar: el IVA se paga igual
    pago($contract, 178500, '2026-11-05');                        // cobrado sin factura: no se toma en cuenta

    $this->actingAs(User::factory()->create())
        ->get('/iva?year=2026')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('iva/index')
            ->where('totals.count', 2)
            ->where('totals.tax', 66500)
            ->where('months.9.tax', 47500)               // octubre
            ->where('months.9.f29_due', '2026-11-20')
            ->where('months.11.tax', 19000)              // diciembre
            ->where('months.11.f29_due', '2027-01-20')   // factura del 01-12 se paga el 20 de enero
            ->has('payments', 2)
            ->where('payments.1.status', 'pending')
            ->missing('withoutInvoice')
            ->where('months.10.count', 0));             // noviembre: el pago sin factura no cuenta
});

test('el próximo F29 es el del mes anterior hasta el día 20 y el del mes en curso después', function () {
    $contract = contratoConCotizacion(500000, 95000, 595000);
    pago($contract, 119000, '2026-12-03', '2026-12-01', '102');

    Carbon::setTestNow('2027-01-10');
    $this->actingAs(User::factory()->create())
        ->get('/iva')
        ->assertInertia(fn (Assert $page) => $page
            ->where('nextF29.period_label', 'Diciembre 2026')
            ->where('nextF29.due_date', '2027-01-20')
            ->where('nextF29.days_left', 10)
            ->where('nextF29.tax', 19000));

    Carbon::setTestNow('2026-12-21');
    $this->get('/iva')
        ->assertInertia(fn (Assert $page) => $page
            ->where('nextF29.period_label', 'Diciembre 2026')
            ->where('nextF29.due_date', '2027-01-20'));

    Carbon::setTestNow('2026-12-15');
    $this->get('/iva')
        ->assertInertia(fn (Assert $page) => $page
            ->where('nextF29.period_label', 'Noviembre 2026')
            ->where('nextF29.due_date', '2026-12-20')
            ->where('nextF29.count', 0));
});

test('registra y quita la factura de un pago', function () {
    $contract = contratoConCotizacion(500000, 95000, 595000);
    $payment = pago($contract, 297500, '2026-10-15');
    $user = User::factory()->create();

    $this->actingAs($user)
        ->put("/contratos/{$contract->id}/pagos/{$payment->id}/factura", ['invoice_number' => '1234', 'invoice_date' => '2026-10-16'])
        ->assertRedirect();
    expect($payment->fresh())
        ->invoice_number->toBe('1234')
        ->and($payment->fresh()->invoice_date->toDateString())->toBe('2026-10-16');

    $this->actingAs($user)
        ->put("/contratos/{$contract->id}/pagos/{$payment->id}/factura", ['invoice_number' => '1234', 'invoice_date' => null])
        ->assertSessionHasErrors('invoice_date');

    $this->actingAs($user)
        ->put("/contratos/{$contract->id}/pagos/{$payment->id}/factura", ['invoice_number' => null, 'invoice_date' => null])
        ->assertRedirect();
    expect($payment->fresh()->invoice_date)->toBeNull();
});

test('pide iniciar sesión', function () {
    $this->get('/iva')->assertRedirect('/login');
});
