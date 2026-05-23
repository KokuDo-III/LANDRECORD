<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class FieldVisitNote extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'field_visit_notes';
    protected $guarded    = [];

    public static function record(int $mutationId, int $officerId, string $note, array $meta = []): void
    {
        try {
            static::create(['mutation_id' => $mutationId, 'officer_id' => $officerId, 'note' => $note, 'meta' => $meta]);
        } catch (\Exception $e) {}
    }
}
