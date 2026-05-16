<?php

namespace Database\Factories;

use App\Models\Property;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Property>
 */
class PropertyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'uid' => 'PRP-' . $this->faker->unique()->numerify('######'),
            'user_id' => \App\Models\User::factory(),
            'address' => $this->faker->streetAddress(),
            'city' => $this->faker->city(),
            'zone' => $this->faker->randomElement(['North', 'South', 'East', 'West', 'Central']),
            'area_sqft' => $this->faker->numberBetween(1000, 10000),
            'land_use' => $this->faker->randomElement(['Residential', 'Commercial', 'Agricultural']),
            'estimated_value' => $this->faker->randomFloat(2, 50000, 5000000),
            'status' => $this->faker->randomElement(['clear', 'disputed', 'mutation_pending']),
            'survey_number' => 'SVY-' . $this->faker->numerify('####'),
            'latitude' => $this->faker->latitude(),
            'longitude' => $this->faker->longitude(),
            'aerial_variant' => $this->faker->randomElement(['v1', 'v2', 'v3']),
        ];
    }
}
