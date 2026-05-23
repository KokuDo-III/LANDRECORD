<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class PropertyHistory extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'property_history';
    protected $guarded    = [];

    public static function record(int $propertyId, string $action, array $before, array $after, int $userId): void
    {
        try {
            static::create(['property_id' => $propertyId, 'user_id' => $userId, 'action' => $action, 'before' => $before, 'after' => $after]);
        } catch (\Exception $e) {}
    }
}
