<?php

use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Quotation;
use App\Models\User;
use App\Services\ContractGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function cotizacionListado(Client $client, QuotationStatus $status): Quotation
{
    return Quotation::create([
        'client_id' => $client->id, 'status' => $status, 'issue_date' => '2026-12-01',
        'subtotal' => 1000, 'tax_rate' => 19, 'tax_amount' => 190, 'total' => 1190,
    ]);
}

test('el listado indica qué cotizaciones tienen contrato y permite borrar las que no', function () {
    $client = Client::create(['name' => 'Cliente', 'email' => 'c@test.cl']);
    $draft = cotizacionListado($client, QuotationStatus::Draft);
    $approved = cotizacionListado($client, QuotationStatus::Approved);
    (new ContractGenerator)->generate($approved);

    $this->actingAs(User::factory()->create())
        ->get('/cotizaciones')
        ->assertInertia(fn (Assert $page) => $page
            ->has('quotations.data', 2)
            ->where('quotations.data', fn ($rows) => collect($rows)->pluck('contract_exists', 'id')->sortKeys()->all()
                === [$draft->id => false, $approved->id => true]));

    $this->delete("/cotizaciones/{$draft->id}")->assertRedirect('/cotizaciones');
    expect(Quotation::find($draft->id))->toBeNull();

    // Con contrato no se borra
    $this->delete("/cotizaciones/{$approved->id}")->assertRedirect("/cotizaciones/{$approved->id}");
    expect(Quotation::find($approved->id))->not->toBeNull();
});
