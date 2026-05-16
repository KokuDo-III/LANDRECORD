<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    use HasFactory;
    protected $guarded = [];

    public function property() { return $this->belongsTo(Property::class); }
    public function mutation() { return $this->belongsTo(Mutation::class); }
}
