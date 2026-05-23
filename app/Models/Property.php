<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Property extends Model
{
    use HasFactory;
    protected $guarded = [];
    protected $casts   = ['for_sale' => 'boolean'];

    public function user()       { return $this->belongsTo(User::class); }
    public function taxPayments(){ return $this->hasMany(TaxPayment::class); }
    public function mutations()  { return $this->hasMany(Mutation::class); }
    public function documents()  { return $this->hasMany(Document::class); }
    public function disputes()   { return $this->hasMany(Dispute::class); }
    public function auctions()   { return $this->hasMany(Auction::class); }
}
