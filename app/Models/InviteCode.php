<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class InviteCode extends Model
{
    protected $connection = 'mongodb';
    protected $collection = 'invite_codes';
    protected $guarded    = [];
}
