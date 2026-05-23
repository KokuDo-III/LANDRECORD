<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\WebController;

// ── Public pages (Blade) ──────────────────────────────────────────────────────
Route::get('/',         [WebController::class, 'welcome']);
Route::get('/register', [WebController::class, 'register'])->name('register');

// ── Auth forms ────────────────────────────────────────────────────────────────
Route::get('/login',     [WebController::class, 'login'])->name('login');
Route::post('/login',    [WebController::class, 'doLogin']);
Route::post('/register', [WebController::class, 'doRegister']);
Route::post('/logout',   [WebController::class, 'doLogout'])->name('logout');
Route::get('/logout',    [WebController::class, 'doLogout']);

// ── Public property search (no auth) ─────────────────────────────────────────
Route::get('/search', [WebController::class, 'portal']);

// ── Encumbrance Certificate ───────────────────────────────────────────────────
Route::get('/ec/{id}', [WebController::class, 'generateEC']);

// ── Portals — serve React SPA shell for all portal URLs (no auth middleware) ──
// React handles its own token-based auth internally
Route::get('/citizen/{any?}', [WebController::class, 'portal'])->where('any', '.*');
Route::get('/officer/{any?}', [WebController::class, 'portal'])->where('any', '.*');
Route::get('/admin/{any?}',   [WebController::class, 'portal'])->where('any', '.*');

// ── Fallback ──────────────────────────────────────────────────────────────────
Route::get('/{any}', fn() => redirect('/'))->where('any', '.*');
