<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class MutationEvent extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'mutation_events';
    protected $guarded    = [];

    public static function log(int $mutationId, string $fromStage, string $toStage, int $actorId, ?string $note = null): void
    {
        try {
            static::create(['mutation_id' => $mutationId, 'actor_id' => $actorId, 'from_stage' => $fromStage, 'to_stage' => $toStage, 'note' => $note]);
        } catch (\Exception $e) {}
    }
}
