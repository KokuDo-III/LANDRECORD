<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class ErrorLog extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'error_logs';
    protected $guarded    = [];

    public static function capture(string $message, string $context, array $data = []): void
    {
        try {
            static::create(['message' => $message, 'context' => $context, 'data' => $data]);
        } catch (\Exception $e) {}
    }
}
