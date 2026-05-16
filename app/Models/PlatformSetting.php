<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    protected $table = 'platform_settings';
    protected $guarded = [];

    public static function flags(): array
    {
        return static::pluck('value', 'key')->map(fn($v) => (bool)(int)$v)->toArray();
    }

    public static function flag(string $key, bool $default = false): bool
    {
        $row = static::where('key', $key)->first();
        return $row ? (bool)(int)$row->value : $default;
    }
}
