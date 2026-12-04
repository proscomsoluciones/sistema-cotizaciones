<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Catálogo: categoría, tipo (servicio o producto físico) y si se cobra de forma recurrente.
     */
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->string('category', 30)->nullable()->after('name');
            $table->string('type', 20)->default('service')->after('category');
            $table->boolean('recurring')->default(false)->after('unit');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn(['category', 'type', 'recurring']);
        });
    }
};
