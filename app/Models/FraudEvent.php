<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class FraudEvent extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'fraud_events';
    protected $guarded    = [];

    public static function flag(int $propertyId, string $rule, array $context = []): void
    {
        try {
            static::create(['property_id' => $propertyId, 'rule' => $rule, 'context' => $context, 'resolved' => false]);
        } catch (\Exception $e) {}
    }
}
