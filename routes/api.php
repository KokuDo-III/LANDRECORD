<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ApiController;
use Illuminate\Support\Facades\Auth;

// ── Public auth endpoints ─────────────────────────────────────────────────────
// Public: platform flags (checked before auth for maintenance mode)
Route::get('/platform/flags', function () {
    return response()->json(\Cache::remember('platform_flags', 120, fn() => \App\Models\PlatformSetting::flags()));
});

Route::post('/forgot-password', function (Request $request) {
    $request->validate(['email' => 'required|email']);
    // Always return success to prevent email enumeration
    $exists = \App\Models\User::where('email', $request->email)->exists();
    // In production: if $exists, queue a password reset email here
    \Illuminate\Support\Facades\Log::info('Password reset requested', [
        'email' => $request->email,
        'found' => $exists,
    ]);
    return response()->json(['message' => 'If this email is registered, a reset link has been sent.']);
});

Route::post('/login', function (Request $request) {
    $creds = $request->validate(['email' => 'required|email', 'password' => 'required']);
    if (!Auth::attempt($creds)) {
        \App\Models\AuditLog::log([
            'user_id'    => null,
            'action'     => 'login_failed',
            'details'    => 'Failed login attempt for ' . $request->email,
            'ip_address' => $request->ip(),
        ]);
        return response()->json(['message' => 'Invalid credentials'], 401);
    }
    $user = Auth::user();
    $token = $user->createToken('spa')->plainTextToken;
    try { \App\Models\AuditLog::log([
        'user_id'    => $user->id,
        'action'     => 'login',
        'details'    => "{$user->name} logged in as {$user->role}",
        'ip_address' => $request->ip(),
    ]); } catch (\Exception $e) {}
    return response()->json(['token' => $token, 'user' => $user]);
});

Route::post('/logout', function (Request $request) {
    $user = $request->user();
    if ($user) {
        \App\Models\AuditLog::log([
            'user_id'    => $user->id,
            'action'     => 'logout',
            'details'    => "{$user->name} logged out",
            'ip_address' => $request->ip(),
        ]);
    }
    $request->user()?->currentAccessToken()?->delete();
    return response()->json(['message' => 'Logged out']);
})->middleware('auth:sanctum');

// Public properties search — auth is optional; gated by public_search flag when unauthenticated
Route::get('/properties', [ApiController::class, 'properties']);
Route::get('/public/search', [ApiController::class, 'publicSearch']);

// ── Protected endpoints ───────────────────────────────────────────────────────
Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    Route::get('/citizen/dashboard',  [ApiController::class, 'citizenDashboard']);
    Route::get('/notifications',      [ApiController::class, 'notifications']);
    Route::get('/citizen/taxes',         [ApiController::class, 'citizenTaxes']);
    Route::get('/citizen/mutations',     [ApiController::class, 'citizenMutations']);
    Route::get('/marketplace',           [ApiController::class, 'marketplace']);
    Route::patch('/properties/{id}/listing', [ApiController::class, 'toggleListing']);
    Route::post('/citizen/taxes/{id}/pay', [ApiController::class, 'payTax']);
    Route::post('/create-order', [ApiController::class, 'createOrder']);
    Route::post('/verify-payment', [ApiController::class, 'verifyPayment']);

    Route::get('/citizen/documents',  [ApiController::class, 'citizenDocuments']);
    Route::get('/citizen/receipts',   [ApiController::class, 'citizenReceipts']);
    Route::get('/citizen/disputes',   [ApiController::class, 'citizenDisputes']);
    Route::post('/citizen/disputes',  [ApiController::class, 'citizenFileDispute']);
    Route::post('/citizen/disputes/{id}/documents', [ApiController::class, 'uploadDisputeDocument']);
    Route::get('/properties/{id}',    [ApiController::class, 'propertyDetail']);
    Route::post('/mutations',                       [ApiController::class, 'submitMutation']);
    Route::post('/mutations/{id}/documents',        [ApiController::class, 'uploadMutationDocument']);
    Route::get('/documents/{id}/download',          [ApiController::class, 'downloadDocument']);
    Route::post('/properties/register',                       [ApiController::class, 'registerProperty']);
    Route::post('/properties/{id}/documents',                 [ApiController::class, 'uploadPropertyDocument']);
    Route::post('/citizen/purchase-request',                  [ApiController::class, 'citizenPurchaseRequest']);
    Route::patch('/documents/{id}/verify',                    [ApiController::class, 'verifyDocument']);
    Route::get('/officer/property-registrations',             [ApiController::class, 'officerPendingRegistrations']);
    Route::patch('/officer/property-registrations/{id}',      [ApiController::class, 'reviewPropertyRegistration']);
    
    Route::get('/officer/dashboard', [ApiController::class, 'officerDashboard']);
    Route::get('/officer/mutations', [ApiController::class, 'officerMutations']);
    Route::get('/officer/disputes', [ApiController::class, 'officerDisputes']);
    Route::patch('/officer/disputes/{id}', [ApiController::class, 'updateDispute']);
    Route::get('/officer/fraud', [ApiController::class, 'officerFraud']);
    Route::get('/officer/badges', [ApiController::class, 'officerBadges']);
    Route::patch('/officer/fraud/{id}/dismiss', [ApiController::class, 'dismissFraudFlag']);
    
    Route::patch('/mutations/{id}/stage', [ApiController::class, 'updateMutation']);

    Route::get('/admin/dashboard',   [ApiController::class, 'adminDashboard']);
    Route::get('/admin/analytics',   [ApiController::class, 'adminAnalytics']);
    Route::get('/admin/properties',  [ApiController::class, 'adminProperties']);
    Route::get('/admin/zones',       [ApiController::class, 'adminZones']);
    Route::get('/admin/users',           [ApiController::class, 'adminUsers']);
    Route::patch('/admin/users/{id}/role', [ApiController::class, 'updateUserRole']);
    Route::get('/admin/tax',         [ApiController::class, 'adminTax']);
    Route::get('/admin/auctions',    [ApiController::class, 'adminAuctions']);
    Route::post('/admin/auctions',   [ApiController::class, 'createAuction']);
    Route::get('/admin/system-info', [ApiController::class, 'systemInfo']);
    Route::get('/admin/audit',       [ApiController::class, 'adminAudit']);
    Route::get('/admin/settings',    [ApiController::class, 'adminGetSettings']);
    Route::patch('/admin/settings',  [ApiController::class, 'adminSaveSettings']);

    Route::get('/admin/escalations',              [ApiController::class, 'adminEscalations']);
    Route::patch('/admin/escalations/{id}',       [ApiController::class, 'adminResolveEscalation']);

    Route::get('/admin/invites',          [ApiController::class, 'adminListInvites']);
    Route::post('/admin/invites',         [ApiController::class, 'adminGenerateInvite']);
    Route::delete('/admin/invites/{id}',  [ApiController::class, 'adminRevokeInvite']);
});
