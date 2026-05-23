<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class NotificationHistory extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'notification_history';
    protected $guarded    = [];

    public static function push(int $userId, string $type, string $message, array $data = []): void
    {
        try {
            static::create(['user_id' => $userId, 'type' => $type, 'message' => $message, 'data' => $data, 'read' => false]);
        } catch (\Exception $e) {}
    }
}
