<?php

namespace Database\Factories;

use App\Models\Mutation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Mutation>
 */
class MutationFactory extends Factory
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
            'from_user_id' => \App\Models\User::factory(),
            'to_user_id' => \App\Models\User::factory(),
            'stage' => $this->faker->randomElement(['Pending Review', 'Document Verification', 'Field Inspection', 'Approved', 'Rejected']),
            'priority' => $this->faker->randomElement(['high', 'medium', 'low']),
            'filed_at' => $this->faker->dateTimeBetween('-1 year', 'now'),
            'completed_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),
        ];
    }
}
