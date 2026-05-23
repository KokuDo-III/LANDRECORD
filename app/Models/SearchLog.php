<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class SearchLog extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'search_logs';
    protected $guarded    = [];

    public static function record(?int $userId, string $query, int $resultCount): void
    {
        try {
            static::create(['user_id' => $userId, 'query' => $query, 'result_count' => $resultCount]);
        } catch (\Exception $e) {}
    }
}
