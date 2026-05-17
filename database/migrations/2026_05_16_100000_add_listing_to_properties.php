<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->boolean('for_sale')->default(false);
            $table->decimal('asking_price', 12, 2)->nullable();
            $table->text('sale_note')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn(['for_sale', 'asking_price', 'sale_note']);
        });
    }
};
