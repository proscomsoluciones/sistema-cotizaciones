<?php

use App\Enums\PaymentStatus;
use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\ContractPayment;
use App\Models\Quotation;
use App\Models\User;
use App\Services\ContractGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

afterEach(fn () => Carbon::setTestNow());

test('el panel muestra cobrado del mes, por cobrar, vencidos, cotizaciones en espera y próximo F29', function () {
    Carbon::setTestNow('2026-12-04');
    $client = Client::create(['name' => 'Cliente KPI', 'email' => 'kpi@test.cl']);
    $quotation = Quotation::create([
        'client_id' => $client->id, 'status' => QuotationStatus::Approved, 'issue_date' => '2026-11-01',
        'subtotal' => 500000, 'tax_rate' => 19, 'tax_amount' => 95000, 'total' => 595000,
    ]);
    $contract = (new ContractGenerator)->generate($quotation);
    Quotation::create([
        'client_id' => $client->id, 'status' => QuotationStatus::Sent, 'issue_date' => '2026-12-01',
        'subtotal' => 100000, 'tax_rate' => 19, 'tax_amount' => 19000, 'total' => 119000,
    ]);

    $pago = fn (array $data) => ContractPayment::create(['contract_id' => $contract->id, 'label' => 'Pago', ...$data]);
    $pago(['amount' => 119000, 'status' => PaymentStatus::Paid, 'paid_at' => '2026-12-02', 'paid_amount' => 119000, 'invoice_date' => '2026-11-20']);
    $pago(['amount' => 238000, 'status' => PaymentStatus::Paid, 'paid_at' => '2026-11-10', 'paid_amount' => 238000]);
    $pago(['amount' => 100000, 'status' => PaymentStatus::Pending, 'due_date' => '2026-11-30']);   // vencido
    $pago(['amount' => 50000, 'status' => PaymentStatus::Pending, 'due_date' => '2026-12-30']);

    $this->actingAs(User::factory()->create())
        ->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page
            ->where('kpis.collectedThisMonth', 119000)
            ->where('kpis.collectedLastMonth', 238000)
            ->where('kpis.receivable', 150000)
            ->where('kpis.receivableCount', 2)
            ->where('kpis.overdueAmount', 100000)
            ->where('kpis.overdueCount', 1)
            ->where('kpis.sentValue', 119000)
            ->where('kpis.nextF29.due_date', '2026-12-20')   // IVA de la factura de noviembre
            ->where('kpis.nextF29.tax', 19000)
            ->where('kpis.overdueF29Count', 0));
});
