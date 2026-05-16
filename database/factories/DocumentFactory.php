<?php

namespace Database\Factories;

use App\Models\Document;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Document>
 */
class DocumentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'property_id' => \App\Models\Property::factory(),
            'mutation_id' => \App\Models\Mutation::factory(),
            'name' => $this->faker->word() . '.pdf',
            'file_path' => 'documents/' . $this->faker->uuid() . '.pdf',
            'size' => $this->faker->numberBetween(1024, 512000),
            'type' => $this->faker->randomElement(['Deed', 'Tax Receipt', 'Survey Map']),
            'status' => $this->faker->randomElement(['Verified', 'Pending', 'Rejected']),
        ];
    }
}
