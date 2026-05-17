<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Property;
use App\Models\Mutation;
use App\Models\TaxPayment;
use App\Models\Dispute;
use App\Models\Document;
use App\Models\Auction;
use App\Models\AuditLog;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── Official accounts (password: TerraLedger@2026) ──────────────────────
        $citizen = User::firstOrCreate(['email' => 'citizen@terraledger.gov.in'], [
            'name'     => 'Aarav Mehta',
            'role'     => 'citizen',
            'password' => bcrypt('TerraLedger@2026'),
            'aadhaar'  => '1234-5678-9012',
            'phone'    => '+91-9876543210',
            'zone'     => 'Zone-04',
        ]);

        $officer = User::firstOrCreate(['email' => 'officer@terraledger.gov.in'], [
            'name'     => 'Inspector R. Sharma',
            'role'     => 'officer',
            'password' => bcrypt('TerraLedger@2026'),
            'aadhaar'  => '2345-6789-0123',
            'phone'    => '+91-9876543211',
            'zone'     => 'Zone-04',
        ]);

        $admin = User::firstOrCreate(['email' => 'registrar@terraledger.gov.in'], [
            'name'     => 'Smt. Sonal Kapoor',
            'role'     => 'admin',
            'password' => bcrypt('TerraLedger@2026'),
            'aadhaar'  => '3456-7890-1234',
            'phone'    => '+91-9876543212',
            'zone'     => 'HQ',
        ]);

        // Only seed extra data if this is a fresh DB
        if (User::count() <= 3) {
            User::factory(10)->create();
            Property::factory(50)->create();
            Mutation::factory(20)->create();
            TaxPayment::factory(100)->create();
            Dispute::factory(15)->create();
            Document::factory(30)->create();
            Auction::factory(10)->create();
            AuditLog::factory(50)->create();
        }
    }
}
