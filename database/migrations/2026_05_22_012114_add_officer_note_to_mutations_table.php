<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('mutations', function (Blueprint $table) {
            $table->text('officer_note')->nullable();
            $table->text('admin_note')->nullable();
            $table->unsignedBigInteger('escalated_by')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('mutations', function (Blueprint $table) {
            $table->dropColumn(['officer_note', 'admin_note', 'escalated_by']);
        });
    }
};
