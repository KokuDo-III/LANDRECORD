<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class UserActivity extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'user_activity';
    protected $guarded    = [];

    public static function track(int $userId, string $action, array $meta = []): void
    {
        try {
            static::create(['user_id' => $userId, 'action' => $action, 'meta' => $meta]);
        } catch (\Exception $e) {}
    }
}
