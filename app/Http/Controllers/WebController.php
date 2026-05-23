<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\UserActivity;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Models\Property;
use App\Models\Mutation;
use App\Models\TaxPayment;
use App\Models\InviteCode;

class WebController extends Controller
{
    public function welcome()
    {
        return view('welcome');
    }

    public function login()
    {
        if (Auth::check()) {
            return redirect($this->dashboardFor(Auth::user()->role));
        }
        return view('auth.login');
    }

    public function register()
    {
        if (Auth::check()) {
            return redirect($this->dashboardFor(Auth::user()->role));
        }
        return view('auth.register');
    }

    public function doLogin(Request $request)
    {
        $creds = $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        if (!Auth::attempt($creds, $request->boolean('remember'))) {
            return back()->withErrors(['email' => 'Invalid credentials.'])->withInput();
        }

        $user  = Auth::user();
        $token = $user->createToken('web-session')->plainTextToken;

        UserActivity::track($user->id, 'login', ['ip' => $request->ip(), 'role' => $user->role]);

        return redirect($this->dashboardFor($user->role))
            ->cookie('tl_token', $token, 60 * 24 * 7)
            ->cookie('tl_user', json_encode(['id'=>$user->id,'name'=>$user->name,'email'=>$user->email,'role'=>$user->role]), 60 * 24 * 7);
    }

    public function doRegister(Request $request)
    {
        $data = $request->validate([
            'name'        => ['required', 'string', 'max:255', 'regex:/^[a-zA-Z\s\'\-\.]+$/'],
            'email'       => ['required', 'email', 'unique:users', 'regex:/^[^0-9]+$/'],
            'password'    => 'required|min:8|confirmed',
            'invite_code' => 'nullable|string',
        ], [
            'name.regex'  => 'Name must contain only letters — no numbers allowed.',
            'email.regex' => 'Email address must not contain numbers.',
        ]);

        $invite = trim($request->input('invite_code', ''));
        $email  = strtolower($data['email']);
        $role   = 'citizen';

        if (!empty($invite)) {
            $hashed     = hash('sha256', $invite);
            $inviteCode = InviteCode::where('hash', $hashed)->where('used', false)->first();

            if (!$inviteCode) {
                return back()->withErrors(['invite_code' => 'Invalid or already used invite code.'])->withInput();
            }

            $role = $inviteCode->role;
        } elseif (str_ends_with($email, '@gov.in') || str_ends_with($email, '@terraledger.gov.in')) {
            $role = 'officer';
        }

        $user = User::create([
            'name'     => $data['name'],
            'email'    => $data['email'],
            'password' => bcrypt($data['password']),
            'role'     => $role,
        ]);

        if (!empty($invite) && isset($inviteCode)) {
            $inviteCode->update(['used' => true, 'used_by' => $user->id]);
        }

        Auth::login($user);
        $token = $user->createToken('web-session')->plainTextToken;

        return redirect('/citizen/dashboard')
            ->cookie('tl_token', $token, 60 * 24 * 7)
            ->cookie('tl_user', json_encode(['id'=>$user->id,'name'=>$user->name,'email'=>$user->email,'role'=>$user->role]), 60 * 24 * 7);
    }

    public function doLogout(Request $request)
    {
        $user = Auth::user();
        if ($user) {
            $user->tokens()->delete(); // revoke ALL tokens
        }
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect('/login')
            ->withoutCookie('tl_token')
            ->withoutCookie('tl_user')
            ->withoutCookie('terraledger-session');
    }

    public function portal(Request $request)
    {
        // React handles auth internally via localStorage token.
        // If user has a Laravel session, inject their token so React picks it up.
        return view('layouts.portal');
    }

    public function generateEC(Request $request, $id)
    {
        $user = Auth::user();
        if (!$user) return redirect('/login');

        $property = Property::with('user')->findOrFail($id);

        if ($user->role === 'citizen' && $property->user_id !== $user->id) {
            abort(403, 'Access denied.');
        }

        $mutations = Mutation::with(['fromUser', 'toUser'])
            ->where('property_id', $id)
            ->where('stage', 'Approved')
            ->orderBy('completed_at')
            ->get();

        $taxes = TaxPayment::where('property_id', $id)
            ->orderBy('fiscal_year')
            ->get();

        $ecNumber = 'EC/' . strtoupper(substr(md5($id . now()->year), 0, 6)) . '/' . now()->year;

        return view('ec', compact('property', 'mutations', 'taxes', 'ecNumber', 'user'));
    }

    private function dashboardFor(string $role): string
    {
        return match($role) {
            'officer' => '/officer/dashboard',
            'admin'   => '/admin/dashboard',
            default   => '/citizen/dashboard',
        };
    }
}
