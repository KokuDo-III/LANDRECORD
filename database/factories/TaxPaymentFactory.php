<?php

namespace Database\Factories;

use App\Models\TaxPayment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TaxPayment>
 */
class TaxPaymentFactory extends Factory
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
            'amount' => $this->faker->randomFloat(2, 100, 5000),
            'fiscal_year' => $this->faker->randomElement(['2023-2024', '2024-2025']),
            'paid_at' => $this->faker->optional()->dateTimeBetween('-1 year', 'now'),
            'receipt_number' => 'RCPT-' . $this->faker->unique()->numerify('######'),
        ];
    }
}
