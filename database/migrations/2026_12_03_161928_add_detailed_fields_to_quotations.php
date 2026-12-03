<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->string('city')->nullable()->after('address');
            $table->string('industry')->nullable()->after('city');
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->string('title')->nullable()->after('client_id');
            $table->text('introduction')->nullable()->after('title');
            $table->string('technology')->nullable()->after('introduction');
            $table->string('delivery_time')->nullable()->after('technology');
            $table->string('pricing_mode')->default('per_item')->after('tax_rate');
            $table->boolean('prices_include_tax')->default(true)->after('pricing_mode');
            $table->decimal('global_price', 12, 2)->nullable()->after('prices_include_tax');
            $table->string('payment_template')->nullable()->after('global_price');
            $table->unsignedTinyInteger('installments_count')->nullable()->after('payment_template');
            $table->json('scope')->nullable()->after('installments_count');
            $table->json('conditions')->nullable()->after('scope');
        });

        // Las cotizaciones existentes se calcularon con precios netos: se conservan así.
        DB::table('quotations')->update(['prices_include_tax' => false]);
        DB::table('quotations')->whereNotNull('notes')->update(['introduction' => DB::raw('notes')]);

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn('notes');
        });

        Schema::table('quotation_items', function (Blueprint $table) {
            $table->string('title')->nullable()->after('product_id');
            $table->text('description')->change();
            $table->string('duration')->nullable()->after('description');
            $table->decimal('tax_amount', 12, 2)->default(0)->after('subtotal');
            $table->decimal('total', 12, 2)->default(0)->after('tax_amount');
        });

        $this->backfillItemTaxes();
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->text('notes')->nullable()->after('total');
        });

        DB::table('quotations')->whereNotNull('introduction')->update(['notes' => DB::raw('introduction')]);

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn([
                'title', 'introduction', 'technology', 'delivery_time', 'pricing_mode', 'prices_include_tax',
                'global_price', 'payment_template', 'installments_count', 'scope', 'conditions',
            ]);
        });

        Schema::table('quotation_items', function (Blueprint $table) {
            $table->dropColumn(['title', 'duration', 'tax_amount', 'total']);
            $table->string('description')->change();
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn(['city', 'industry']);
        });
    }

    /**
     * Reparte el IVA ya guardado en cada cotización entre sus líneas, sin alterar los totales.
     */
    private function backfillItemTaxes(): void
    {
        foreach (DB::table('quotations')->get(['id', 'tax_amount']) as $quotation) {
            $items = DB::table('quotation_items')->where('quotation_id', $quotation->id)->orderBy('id')->get(['id', 'subtotal']);
            $netTotal = (float) $items->sum('subtotal');
            $taxTotal = (float) $quotation->tax_amount;
            $allocated = 0.0;

            foreach ($items->values() as $index => $item) {
                $tax = match (true) {
                    $index === $items->count() - 1 => round($taxTotal - $allocated, 2),
                    $netTotal > 0 => round($taxTotal * (float) $item->subtotal / $netTotal),
                    default => 0.0,
                };
                $allocated += $tax;

                DB::table('quotation_items')->where('id', $item->id)->update([
                    'tax_amount' => $tax,
                    'total' => (float) $item->subtotal + $tax,
                ]);
            }
        }
    }
};
