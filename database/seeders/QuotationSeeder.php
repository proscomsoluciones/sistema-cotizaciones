<?php

namespace Database\Seeders;

use App\Enums\PaymentStatus;
use App\Enums\QuotationStatus;
use App\Models\Client;
use App\Models\Product;
use App\Models\Quotation;
use App\Services\ContractGenerator;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;

class QuotationSeeder extends Seeder
{
    public function run(): void
    {
        $products = Product::query()->get()->keyBy('name');
        $contractGenerator = app(ContractGenerator::class);

        // 1. Borrador
        $this->createQuotation(
            client: Client::where('name', 'Comercial Andes Ltda.')->first(),
            items: [
                ['product' => $products['Desarrollo de sitio web'], 'quantity' => 1],
                ['product' => $products['Hosting y dominio'], 'quantity' => 1],
            ],
            issueDate: now(),
        );

        // 2. Enviada, esperando respuesta del cliente
        $sent = $this->createQuotation(
            client: Client::where('name', 'Constructora Valle Sur SpA')->first(),
            items: [
                ['product' => $products['Desarrollo de aplicación móvil'], 'quantity' => 1],
                ['product' => $products['Consultoría e implementación TI'], 'quantity' => 10],
            ],
            issueDate: now()->subDays(5),
            validUntil: now()->addDays(10),
        );
        $sent->generateApprovalToken();
        $sent->status = QuotationStatus::Sent;
        $sent->sent_at = now()->subDays(5);
        $sent->save();

        // 3. Aprobada, con contrato y plan de pagos (anticipo ya cobrado)
        $approvedWithPlan = $this->createQuotation(
            client: Client::where('name', 'Clínica Bienestar Ltda.')->first(),
            items: [
                ['product' => $products['Integración de medios de pago'], 'quantity' => 1],
                ['product' => $products['Soporte y mantención mensual'], 'quantity' => 3],
            ],
            issueDate: now()->subDays(20),
        );
        $approvedWithPlan->generateApprovalToken();
        $approvedWithPlan->status = QuotationStatus::Approved;
        $approvedWithPlan->approved_at = now()->subDays(18);
        $approvedWithPlan->save();

        $contractWithPlan = $contractGenerator->generate($approvedWithPlan);
        $total = (float) $contractWithPlan->total_amount;
        $advance = round($total * 0.5);

        $contractWithPlan->payments()->create([
            'label' => 'Anticipo (50%)',
            'percentage' => 50,
            'amount' => $advance,
            'status' => PaymentStatus::Paid,
            'paid_at' => now()->subDays(17),
            'paid_amount' => $advance,
            'payment_method' => 'transferencia',
            'order' => 0,
        ]);
        $contractWithPlan->payments()->create([
            'label' => 'Pago final (50%)',
            'percentage' => 50,
            'amount' => $total - $advance,
            'due_date' => now()->addDays(10),
            'order' => 1,
        ]);

        // 4. Aprobada, con contrato, sin plan de pagos todavía
        $approvedNoPlan = $this->createQuotation(
            client: Client::where('name', 'Distribuidora Pacífico SpA')->first(),
            items: [
                ['product' => $products['Integración de APIs de terceros'], 'quantity' => 1],
                ['product' => $products['Desarrollo de sitio web'], 'quantity' => 1],
            ],
            issueDate: now()->subDays(8),
        );
        $approvedNoPlan->generateApprovalToken();
        $approvedNoPlan->status = QuotationStatus::Approved;
        $approvedNoPlan->approved_at = now()->subDays(7);
        $approvedNoPlan->save();
        $contractGenerator->generate($approvedNoPlan);

        // 5. Rechazada
        $rejected = $this->createQuotation(
            client: Client::where('name', 'Fundación EducaChile')->first(),
            items: [
                ['product' => $products['Consultoría e implementación TI'], 'quantity' => 15],
            ],
            issueDate: now()->subDays(12),
        );
        $rejected->generateApprovalToken();
        $rejected->status = QuotationStatus::Rejected;
        $rejected->rejected_at = now()->subDays(10);
        $rejected->save();

        // 6. Cotización con el formato detallado (alcance, etapas con IVA incluido, condiciones)
        $this->createDetailedQuotation();
    }

    /**
     * Cotización con el formato detallado: alcance, etapas con IVA incluido y condiciones.
     */
    private function createDetailedQuotation(): void
    {
        $client = Client::updateOrCreate(
            ['tax_id' => '76.973.108-3'],
            [
                'name' => 'Sociedad Comercial Carvajal y Herrera SpA',
                'city' => 'Catemu, Región de Valparaíso',
                'industry' => 'Venta de Ropa, Zapatos y Accesorios',
            ],
        );

        $quotation = Quotation::create([
            'folio' => Quotation::nextFolio(),
            'client_id' => $client->id,
            'title' => 'Cotización Sistema POS e Inventario',
            'technology' => 'Laravel + React + MySQL',
            'delivery_time' => '3 sem.',
            'status' => QuotationStatus::Draft,
            'issue_date' => now(),
            'valid_until' => now()->addDays(15),
            'tax_rate' => 19,
            'pricing_mode' => Quotation::PRICING_PER_ITEM,
            'prices_include_tax' => true,
            'payment_template' => '50_50',
            'introduction' => 'Estimado equipo de Sociedad Comercial Carvajal y Herrera SpA, presentamos el detalle técnico y económico para el desarrollo e implementación de su Sistema de Control de Inventario, Punto de Venta (POS) y Generación de Códigos de Barras, diseñado a medida para la gestión de vestuario, calzado y accesorios.',
            'scope' => [
                ['title' => 'Gestión de carga de inventario inicial', 'description' => 'Carga inicial y/o masiva de productos, matriz de variantes (talla y color), códigos SKU, precios y stock a partir de las planillas entregadas por el cliente.'],
                ['title' => 'Control de inventario y Kardex', 'description' => 'Administración centralizada de productos por variantes, registro histórico de movimientos y alertas automáticas de stock crítico.'],
                ['title' => 'Módulo generador e impresor de códigos de barras', 'description' => 'Creación automática de códigos EAN-13 y cola de impresión de etiquetas con nombre, talla, color, código y precio.'],
                ['title' => 'Punto de venta (POS) para tienda física', 'description' => 'Caja rápida compatible con lector de códigos, cambios y devoluciones, y apertura, arqueo y cierre de caja por turno.'],
                ['title' => 'Capacitación incluida (3 sesiones)', 'description' => '3 sesiones prácticas de 60 minutos para el equipo de caja y bodega.'],
            ],
            'conditions' => config('company.default_quotation_conditions'),
        ]);

        $quotation->items()->createMany([
            ['title' => 'Etapa 1', 'description' => 'Arquitectura, base de datos, carga de inventario talla/color y módulo de códigos de barras', 'duration' => '1,5 sem.', 'quantity' => 1, 'unit_price' => 300000, 'subtotal' => 0],
            ['title' => 'Etapa 2', 'description' => 'Módulo POS, impresora térmica de etiquetas incluida y 3 capacitaciones (60 min c/u)', 'duration' => '1,5 sem.', 'quantity' => 1, 'unit_price' => 300000, 'subtotal' => 0],
        ]);

        $quotation->load('items');
        $quotation->recalculateTotals();
        $quotation->save();
    }

    /**
     * @param  list<array{product: Product, quantity: int|float}>  $items
     */
    private function createQuotation(Client $client, array $items, CarbonInterface $issueDate, ?CarbonInterface $validUntil = null): Quotation
    {
        $quotation = Quotation::create([
            'folio' => Quotation::nextFolio(),
            'client_id' => $client->id,
            'status' => QuotationStatus::Draft,
            'issue_date' => $issueDate,
            'valid_until' => $validUntil,
            'tax_rate' => 19,
            'prices_include_tax' => false, // los precios del catálogo son netos
        ]);

        foreach ($items as $item) {
            /** @var Product $product */
            $product = $item['product'];
            $quantity = $item['quantity'];
            $unitPrice = (float) $product->unit_price;

            $quotation->items()->create([
                'product_id' => $product->id,
                'description' => $product->name,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'subtotal' => round($quantity * $unitPrice, 2),
            ]);
        }

        $quotation->load('items');
        $quotation->recalculateTotals();
        $quotation->save();

        return $quotation;
    }
}
