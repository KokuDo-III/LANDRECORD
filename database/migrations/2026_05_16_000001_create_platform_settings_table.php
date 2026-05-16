<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('platform_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('value')->default('0');
            $table->timestamps();
        });

        $now = now();
        DB::table('platform_settings')->insert([
            ['key' => 'auction_module',        'value' => '1', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'mutation_notifications', 'value' => '1', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'fraud_detection',        'value' => '1', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'public_search',          'value' => '0', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'maintenance_mode',       'value' => '0', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_settings');
    }
};
