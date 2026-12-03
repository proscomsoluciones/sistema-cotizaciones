<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Factura de cada pago: el IVA se declara en el F29 del mes en que se emite la factura.
     */
    public function up(): void
    {
        Schema::table('contract_payments', function (Blueprint $table) {
            $table->string('invoice_number', 50)->nullable()->after('paid_amount');
            $table->date('invoice_date')->nullable()->after('invoice_number');
            $table->index('invoice_date');
        });
    }

    public function down(): void
    {
        Schema::table('contract_payments', function (Blueprint $table) {
            $table->dropIndex(['invoice_date']);
            $table->dropColumn(['invoice_number', 'invoice_date']);
        });
    }
};
