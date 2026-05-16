<?php

namespace Database\Factories;

use App\Models\Dispute;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Dispute>
 */
class DisputeFactory extends Factory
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
            'user_id' => \App\Models\User::factory(),
            'type' => $this->faker->randomElement(['Boundary', 'Ownership', 'Tax']),
            'description' => $this->faker->sentence(),
            'status' => $this->faker->randomElement(['Open', 'In Progress', 'Resolved']),
            'filed_at' => $this->faker->dateTimeBetween('-1 year', 'now'),
            'resolved_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),
        ];
    }
}
