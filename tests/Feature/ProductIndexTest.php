<?php

use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\QuotationItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function productoListado(string $name, bool $active = true): Product
{
    return Product::create(['name' => $name, 'unit_price' => 1000, 'unit' => 'unidad', 'active' => $active]);
}

test('cuenta en cuántas cotizaciones distintas se usa cada producto y filtra por estado', function () {
    $hosting = productoListado('Hosting');
    productoListado('Antiguo', false);
    $client = Client::create(['name' => 'Cliente', 'email' => 'c@test.cl']);

    foreach ([2, 1] as $lines) {
        $quotation = Quotation::create([
            'client_id' => $client->id, 'status' => QuotationStatus::Draft, 'issue_date' => '2026-12-01',
            'subtotal' => 1000, 'tax_rate' => 19, 'tax_amount' => 190, 'total' => 1190,
        ]);
        for ($i = 0; $i < $lines; $i++) {
            QuotationItem::create([
                'quotation_id' => $quotation->id, 'product_id' => $hosting->id,
                'description' => 'Hosting', 'quantity' => 1, 'unit_price' => 1000, 'subtotal' => 1000,
            ]);
        }
    }

    $this->actingAs(User::factory()->create());

    $this->get('/productos')
        ->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 2)
            ->where('products.data.1.name', 'Hosting')
            ->where('products.data.1.quotations_count', 2)   // 3 líneas en 2 cotizaciones
            ->where('products.data.0.quotations_count', 0));

    $this->get('/productos?status=inactive')
        ->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.name', 'Antiguo')
            ->where('filters.status', 'inactive'));

    $this->get('/productos?status=active')
        ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('products.data.0.name', 'Hosting'));
});
