<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class AuditLog extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'audit_logs';

    protected $guarded = [];

    public function user() { return $this->belongsTo(User::class); }

    public static function log(array $attributes = []): void
    {
        try {
            $instance = new static($attributes);
            $instance->save();
        } catch (\Exception $e) {}
    }
}
