<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use App\Models\User;
use App\Models\Property;
use App\Models\Mutation;
use App\Models\TaxPayment;
use App\Models\Dispute;
use App\Models\Document;
use App\Models\Auction;
use App\Models\AuditLog;
use Database\Factories\DocumentFactory;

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
            $mutations = Mutation::factory(20)->create();
            TaxPayment::factory(100)->create();
            Dispute::factory(15)->create();
            Auction::factory(10)->create();

            // Create real documents (with actual SVG files) for each mutation
            $docSets = [
                ['Sale_Deed.pdf',                'Deed'],
                ['Encumbrance_Certificate.pdf',  'Encumbrance Certificate'],
                ['Buyer_Aadhaar_Masked.pdf',     'Aadhaar'],
                ['No_Objection_Certificate.pdf', 'NOC'],
            ];

            Storage::disk('public')->makeDirectory('mutation-docs');

            foreach ($mutations as $mutation) {
                foreach ($docSets as [$name, $type]) {
                    $svg      = DocumentFactory::makeSvg($name, $type);
                    $filename = 'mutation-docs/' . Str::uuid() . '.svg';
                    Storage::disk('public')->put($filename, $svg);

                    Document::create([
                        'mutation_id' => $mutation->id,
                        'property_id' => $mutation->property_id,
                        'name'        => $name,
                        'file_path'   => $filename,
                        'size'        => strlen($svg),
                        'type'        => $type,
                        'status'      => 'Pending',
                    ]);
                }
            }
        }
    }
}
