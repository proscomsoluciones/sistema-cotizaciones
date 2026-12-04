<?php

use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Quotation;
use App\Models\User;
use App\Services\ContractGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function detailedQuotationPayload(Client $client, array $overrides = []): array
{
    return array_merge([
        'client_id' => $client->id,
        'title' => 'Cotización Sistema POS e Inventario',
        'introduction' => '',
        'technology' => 'Laravel + React + MySQL',
        'delivery_time' => '3 semanas',
        'issue_date' => '2026-12-01',
        'valid_until' => '2026-12-16',
        'tax_rate' => 19,
        'pricing_mode' => 'per_item',
        'prices_include_tax' => true,
        'global_price' => '',
        'payment_template' => '50_50',
        'installments_count' => '',
        'scope' => [
            ['title' => 'Control de inventario y Kardex', 'description' => 'Variantes talla × color.'],
            ['title' => 'Punto de venta (POS)', 'description' => 'Caja rápida con lector de códigos.'],
        ],
        'conditions' => [
            ['title' => 'Garantía técnica', 'description' => '30 días de soporte.'],
        ],
        'items' => [
            ['title' => 'Etapa 1', 'description' => 'Base de datos e inventario', 'duration' => '1,5 sem.', 'quantity' => 1, 'unit_price' => 300000],
            ['title' => 'Etapa 2', 'description' => 'Módulo POS y capacitaciones', 'duration' => '1,5 sem.', 'quantity' => 1, 'unit_price' => 300000],
        ],
    ], $overrides);
}

beforeEach(function () {
    $this->actingAs(User::factory()->create());
    $this->client = Client::create(['name' => 'Sociedad Comercial Carvajal y Herrera SpA', 'tax_id' => '76.973.108-3']);
});

test('prices with tax included are split into net and tax per stage', function () {
    $this->post(route('cotizaciones.store'), detailedQuotationPayload($this->client))->assertRedirect();

    $quotation = Quotation::with('items')->firstOrFail();

    expect((float) $quotation->subtotal)->toBe(504202.0)
        ->and((float) $quotation->tax_amount)->toBe(95798.0)
        ->and((float) $quotation->total)->toBe(600000.0)
        ->and((float) $quotation->items[0]->subtotal)->toBe(252101.0)
        ->and((float) $quotation->items[0]->tax_amount)->toBe(47899.0)
        ->and($quotation->scope)->toHaveCount(2)
        ->and($quotation->conditions[0]['title'])->toBe('Garantía técnica')
        ->and(array_column($quotation->paymentSchedule(), 'amount'))->toBe([300000.0, 300000.0]);
});

test('global pricing uses the project total and leaves stages without value', function () {
    $payload = detailedQuotationPayload($this->client, [
        'pricing_mode' => 'global',
        'global_price' => 1904000,
    ]);

    $this->post(route('cotizaciones.store'), $payload)->assertRedirect();

    $quotation = Quotation::with('items')->firstOrFail();

    expect((float) $quotation->subtotal)->toBe(1600000.0)
        ->and((float) $quotation->tax_amount)->toBe(304000.0)
        ->and((float) $quotation->total)->toBe(1904000.0)
        ->and($quotation->items->sum(fn ($item) => (float) $item->total))->toBe(0.0);
});

test('net prices add tax on top', function () {
    $payload = detailedQuotationPayload($this->client, ['prices_include_tax' => false]);

    $this->post(route('cotizaciones.store'), $payload)->assertRedirect();

    expect((float) Quotation::firstOrFail()->total)->toBe(714000.0);
});

test('duplicate creates a new draft with the same content', function () {
    $this->post(route('cotizaciones.store'), detailedQuotationPayload($this->client));
    $original = Quotation::firstOrFail();
    $original->update(['status' => QuotationStatus::Sent, 'approval_token' => 'abc']);

    $response = $this->post(route('cotizaciones.duplicate', $original));

    $copy = Quotation::with('items')->latest('id')->firstOrFail();
    $response->assertRedirect(route('cotizaciones.edit', $copy));

    expect($copy->id)->not->toBe($original->id)
        ->and($copy->folio)->not->toBe($original->folio)
        ->and($copy->status)->toBe(QuotationStatus::Draft)
        ->and($copy->approval_token)->toBeNull()
        ->and($copy->title)->toBe($original->title)
        ->and($copy->scope)->toBe($original->scope)
        ->and($copy->items)->toHaveCount(2)
        ->and((float) $copy->total)->toBe(600000.0)
        ->and($copy->validityDays())->toBe(15);
});

test('approving a quotation creates the contract payment plan from its payment template', function () {
    $this->post(route('cotizaciones.store'), detailedQuotationPayload($this->client));
    $quotation = Quotation::firstOrFail();
    $quotation->update(['status' => QuotationStatus::Approved]);

    $contract = app(ContractGenerator::class)->generate($quotation->fresh());

    expect($contract->payments)->toHaveCount(2)
        ->and((float) $contract->payments[0]->amount)->toBe(300000.0)
        ->and($contract->terms)->toContain('Control de inventario y Kardex');
});

test('installments are split in whole pesos and add up to the total', function () {
    $payload = detailedQuotationPayload($this->client, [
        'pricing_mode' => 'global',
        'global_price' => 1904000,
        'payment_template' => 'installments',
        'installments_count' => 3,
    ]);

    $this->post(route('cotizaciones.store'), $payload)->assertRedirect();

    $amounts = array_column(Quotation::firstOrFail()->paymentSchedule(), 'amount');

    expect($amounts)->toBe([634666.0, 634666.0, 634668.0])
        ->and(array_sum($amounts))->toBe(1904000.0);
});

test('la forma de pago separa neto e IVA por cuota y las sumas cuadran con la cotización', function () {
    $client = Client::create(['name' => 'Cliente cuotas', 'email' => 'cuotas@test.cl']);
    $quotation = Quotation::create([
        'client_id' => $client->id,
        'status' => QuotationStatus::Draft,
        'issue_date' => '2026-12-03',
        'subtotal' => 720000,
        'tax_rate' => 19,
        'tax_amount' => 136800,
        'total' => 856800,
        'payment_template' => 'installments',
        'installments_count' => 12,
    ]);

    $rows = $quotation->paymentScheduleBreakdown();

    expect($rows)->toHaveCount(12)
        ->and($rows[0])->toMatchArray(['number' => 1, 'net' => 60000.0, 'tax' => 11400.0, 'total' => 71400.0])
        ->and(array_sum(array_column($rows, 'net')))->toEqual(720000)
        ->and(array_sum(array_column($rows, 'tax')))->toEqual(136800)
        ->and(array_sum(array_column($rows, 'total')))->toEqual(856800);
});
