<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Mutation extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $casts = ['filed_at' => 'datetime', 'completed_at' => 'datetime'];

    public function property()  { return $this->belongsTo(Property::class); }
    public function fromUser()  { return $this->belongsTo(User::class, 'from_user_id'); }
    public function toUser()    { return $this->belongsTo(User::class, 'to_user_id'); }
    public function documents() { return $this->hasMany(Document::class); }
}
