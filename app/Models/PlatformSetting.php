<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class PlatformSetting extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'platform_settings';
    protected $guarded    = [];

    public static function flags(): array
    {
        return Cache::remember('platform_flags', 300, function () {
            return static::all()->pluck('value', 'key')
                ->map(fn($v) => (bool)(int)$v)->toArray();
        });
    }

    public static function flag(string $key, bool $default = false): bool
    {
        return static::flags()[$key] ?? $default;
    }

    public static function bustCache(): void
    {
        Cache::forget('platform_flags');
    }
}
