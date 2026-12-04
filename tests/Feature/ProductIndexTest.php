<?php

use App\Enums\ProductCategory;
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

test('guarda categoría, tipo y recurrencia, y filtra el catálogo por categoría y tipo', function () {
    $this->actingAs(User::factory()->create());

    $this->post('/productos', [
        'name' => 'Correo corporativo', 'unit_price' => 30000, 'unit' => 'anual',
        'category' => 'hosting', 'type' => 'service', 'recurring' => true, 'active' => true,
    ])->assertRedirect();
    $this->post('/productos', [
        'name' => 'Impresora de etiquetas', 'unit_price' => 139990, 'unit' => 'unidad',
        'category' => 'hardware', 'type' => 'product', 'active' => true,
    ])->assertRedirect();
    $this->post('/productos', ['name' => 'X', 'unit_price' => 1, 'unit' => 'u', 'category' => 'inventada', 'type' => 'otro'])
        ->assertSessionHasErrors(['category', 'type']);

    expect(Product::where('name', 'Correo corporativo')->first())
        ->category->toBe(ProductCategory::Hosting)
        ->recurring->toBeTrue()
        ->and(Product::where('name', 'Impresora de etiquetas')->first())
        ->type->toBe('product')
        ->recurring->toBeFalse();

    $this->get('/productos?category=hosting')
        ->assertInertia(fn (Assert $page) => $page
            ->has('products.data', 1)
            ->where('products.data.0.name', 'Correo corporativo')
            ->where('filters.category', 'hosting')
            ->has('categories', 7));

    $this->get('/productos?type=product')
        ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('products.data.0.name', 'Impresora de etiquetas'));
});
