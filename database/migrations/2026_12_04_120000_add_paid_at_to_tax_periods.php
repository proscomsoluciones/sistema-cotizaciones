<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Fecha en que se pagó el F29 del período (null = todavía no se paga).
     */
    public function up(): void
    {
        Schema::table('tax_periods', function (Blueprint $table) {
            $table->date('paid_at')->nullable()->after('postponed_months');
        });
    }

    public function down(): void
    {
        Schema::table('tax_periods', function (Blueprint $table) {
            $table->dropColumn('paid_at');
        });
    }
};
