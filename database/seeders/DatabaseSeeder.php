<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;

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

    }
}
