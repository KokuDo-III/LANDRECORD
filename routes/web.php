<?php

use Illuminate\Support\Facades\Route;

// Auth endpoints for SPA
require __DIR__.'/auth.php';

Route::get('/{any}', function () {
    return view('app');
})->where('any', '.*');
