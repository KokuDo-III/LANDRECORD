import os
import glob
import re

schema = {
    "Property": {
        "table": "properties",
        "fields": [
            "$table->id();",
            "$table->string('uid')->unique();",
            "$table->foreignId('user_id')->constrained()->cascadeOnDelete();",
            "$table->string('address');",
            "$table->string('city');",
            "$table->string('zone');",
            "$table->integer('area_sqft');",
            "$table->string('land_use');",
            "$table->decimal('estimated_value', 15, 2);",
            "$table->string('status');",
            "$table->string('survey_number');",
            "$table->decimal('latitude', 10, 8)->nullable();",
            "$table->decimal('longitude', 11, 8)->nullable();",
            "$table->string('aerial_variant')->nullable();",
            "$table->timestamps();"
        ],
        "factory": [
            "'uid' => 'PRP-' . $this->faker->unique()->numerify('######'),",
            "'user_id' => \\App\\Models\\User::factory(),",
            "'address' => $this->faker->streetAddress(),",
            "'city' => $this->faker->city(),",
            "'zone' => $this->faker->randomElement(['North', 'South', 'East', 'West', 'Central']),",
            "'area_sqft' => $this->faker->numberBetween(1000, 10000),",
            "'land_use' => $this->faker->randomElement(['Residential', 'Commercial', 'Agricultural']),",
            "'estimated_value' => $this->faker->randomFloat(2, 50000, 5000000),",
            "'status' => $this->faker->randomElement(['clear', 'disputed', 'mutation_pending']),",
            "'survey_number' => 'SVY-' . $this->faker->numerify('####'),",
            "'latitude' => $this->faker->latitude(),",
            "'longitude' => $this->faker->longitude(),",
            "'aerial_variant' => $this->faker->randomElement(['v1', 'v2', 'v3']),"
        ]
    },
    "Mutation": {
        "table": "mutations",
        "fields": [
            "$table->id();",
            "$table->foreignId('property_id')->constrained()->cascadeOnDelete();",
            "$table->foreignId('from_user_id')->nullable()->constrained('users')->nullOnDelete();",
            "$table->foreignId('to_user_id')->constrained('users')->cascadeOnDelete();",
            "$table->string('stage');",
            "$table->string('priority');",
            "$table->timestamp('filed_at');",
            "$table->timestamp('completed_at')->nullable();",
            "$table->timestamps();"
        ],
        "factory": [
            "'property_id' => \\App\\Models\\Property::factory(),",
            "'from_user_id' => \\App\\Models\\User::factory(),",
            "'to_user_id' => \\App\\Models\\User::factory(),",
            "'stage' => $this->faker->randomElement(['Pending Review', 'Document Verification', 'Field Inspection', 'Approved', 'Rejected']),",
            "'priority' => $this->faker->randomElement(['high', 'medium', 'low']),",
            "'filed_at' => $this->faker->dateTimeBetween('-1 year', 'now'),",
            "'completed_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),"
        ]
    },
    "TaxPayment": {
        "table": "tax_payments",
        "fields": [
            "$table->id();",
            "$table->foreignId('property_id')->constrained()->cascadeOnDelete();",
            "$table->foreignId('user_id')->constrained()->cascadeOnDelete();",
            "$table->decimal('amount', 12, 2);",
            "$table->string('fiscal_year');",
            "$table->timestamp('paid_at')->nullable();",
            "$table->string('receipt_number')->nullable();",
            "$table->timestamps();"
        ],
        "factory": [
            "'property_id' => \\App\\Models\\Property::factory(),",
            "'user_id' => \\App\\Models\\User::factory(),",
            "'amount' => $this->faker->randomFloat(2, 100, 5000),",
            "'fiscal_year' => $this->faker->randomElement(['2023-2024', '2024-2025']),",
            "'paid_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),",
            "'receipt_number' => 'RCPT-' . $this->faker->unique()->numerify('######'),"
        ]
    },
    "Dispute": {
        "table": "disputes",
        "fields": [
            "$table->id();",
            "$table->foreignId('property_id')->constrained()->cascadeOnDelete();",
            "$table->foreignId('user_id')->constrained()->cascadeOnDelete();",
            "$table->string('type');",
            "$table->text('description');",
            "$table->string('status');",
            "$table->timestamp('filed_at');",
            "$table->timestamp('resolved_at')->nullable();",
            "$table->timestamps();"
        ],
        "factory": [
            "'property_id' => \\App\\Models\\Property::factory(),",
            "'user_id' => \\App\\Models\\User::factory(),",
            "'type' => $this->faker->randomElement(['Boundary', 'Ownership', 'Tax']),",
            "'description' => $this->faker->sentence(),",
            "'status' => $this->faker->randomElement(['Open', 'In Progress', 'Resolved']),",
            "'filed_at' => $this->faker->dateTimeBetween('-1 year', 'now'),",
            "'resolved_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),"
        ]
    },
    "Document": {
        "table": "documents",
        "fields": [
            "$table->id();",
            "$table->foreignId('property_id')->nullable()->constrained()->nullOnDelete();",
            "$table->foreignId('mutation_id')->nullable()->constrained()->nullOnDelete();",
            "$table->string('name');",
            "$table->string('file_path');",
            "$table->integer('size');",
            "$table->string('type');",
            "$table->string('status');",
            "$table->timestamps();"
        ],
        "factory": [
            "'property_id' => \\App\\Models\\Property::factory(),",
            "'mutation_id' => \\App\\Models\\Mutation::factory(),",
            "'name' => $this->faker->word() . '.pdf',",
            "'file_path' => 'documents/' . $this->faker->uuid() . '.pdf',",
            "'size' => $this->faker->numberBetween(1024, 512000),",
            "'type' => $this->faker->randomElement(['Deed', 'Tax Receipt', 'Survey Map']),",
            "'status' => $this->faker->randomElement(['Verified', 'Pending', 'Rejected']),"
        ]
    },
    "Auction": {
        "table": "auctions",
        "fields": [
            "$table->id();",
            "$table->foreignId('property_id')->constrained()->cascadeOnDelete();",
            "$table->decimal('due_amount', 12, 2);",
            "$table->decimal('reserve_price', 15, 2);",
            "$table->string('status');",
            "$table->timestamp('scheduled_date');",
            "$table->integer('bids_count')->default(0);",
            "$table->timestamps();"
        ],
        "factory": [
            "'property_id' => \\App\\Models\\Property::factory(),",
            "'due_amount' => $this->faker->randomFloat(2, 5000, 50000),",
            "'reserve_price' => $this->faker->randomFloat(2, 50000, 500000),",
            "'status' => $this->faker->randomElement(['Scheduled', 'Active', 'Completed']),",
            "'scheduled_date' => $this->faker->dateTimeBetween('now', '+1 year'),",
            "'bids_count' => $this->faker->numberBetween(0, 50),"
        ]
    },
    "AuditLog": {
        "table": "audit_logs",
        "fields": [
            "$table->id();",
            "$table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();",
            "$table->string('action');",
            "$table->text('details');",
            "$table->string('ip_address')->nullable();",
            "$table->timestamps();"
        ],
        "factory": [
            "'user_id' => \\App\\Models\\User::factory(),",
            "'action' => $this->faker->randomElement(['login', 'view_property', 'update_mutation']),",
            "'details' => $this->faker->sentence(),",
            "'ip_address' => $this->faker->ipv4(),"
        ]
    }
}

# Find migration files
migration_files = glob.glob('database/migrations/*.php')
for model, data in schema.items():
    table = data['table']
    # find matching migration
    mig_file = next((f for f in migration_files if f"create_{table}_table" in f), None)
    if mig_file:
        with open(mig_file, 'r') as f:
            content = f.read()
        
        # Replace the Schema::create block
        fields_str = "\n            ".join(data['fields'])
        new_schema = f"Schema::create('{table}', function (Blueprint $table) {{\n            {fields_str}\n        }});"
        content = re.sub(r"Schema::create\('.*?', function \(Blueprint \$table\) \{.*?\}\);", lambda m: new_schema, content, flags=re.DOTALL)
        
        with open(mig_file, 'w') as f:
            f.write(content)

    # Find factory file
    fact_file = f"database/factories/{model}Factory.php"
    if os.path.exists(fact_file):
        with open(fact_file, 'r') as f:
            content = f.read()
        
        fields_str = "\n            ".join(data['factory'])
        
        if model == "User":
            content = re.sub(r"return \[.*?\];", lambda m: f"return [\n            {fields_str}\n        ];", content, flags=re.DOTALL)
        else:
            content = re.sub(r"return \[.*?\];", lambda m: f"return [\n            {fields_str}\n        ];", content, flags=re.DOTALL)
            
        with open(fact_file, 'w') as f:
            f.write(content)
            
    # Find model file
    model_file = f"app/Models/{model}.php"
    if os.path.exists(model_file):
        with open(model_file, 'r') as f:
            content = f.read()
            
        if "protected $guarded = [];" not in content:
            content = content.replace("use HasFactory;", "use HasFactory;\n    protected $guarded = [];")
        
        with open(model_file, 'w') as f:
            f.write(content)

# DatabaseSeeder
seeder_content = r"""<?php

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
        User::factory()->create([
            'name' => 'Test Citizen',
            'email' => 'citizen@test.com',
            'role' => 'citizen',
        ]);
        User::factory()->create([
            'name' => 'Test Officer',
            'email' => 'officer@test.com',
            'role' => 'officer',
        ]);
        User::factory()->create([
            'name' => 'Test Admin',
            'email' => 'admin@test.com',
            'role' => 'admin',
        ]);
        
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
"""

with open('database/seeders/DatabaseSeeder.php', 'w') as f:
    f.write(seeder_content)

print("DB setup script completed.")
