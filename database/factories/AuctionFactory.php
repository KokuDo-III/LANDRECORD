<?php

namespace Database\Factories;

use App\Models\Auction;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Auction>
 */
class AuctionFactory extends Factory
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
            'due_amount' => $this->faker->randomFloat(2, 5000, 50000),
            'reserve_price' => $this->faker->randomFloat(2, 50000, 500000),
            'status' => $this->faker->randomElement(['Scheduled', 'Active', 'Completed']),
            'scheduled_date' => $this->faker->dateTimeBetween('now', '+1 year'),
            'bids_count' => $this->faker->numberBetween(0, 50),
        ];
    }
}
