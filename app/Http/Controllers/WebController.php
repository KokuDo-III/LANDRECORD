<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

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

        return redirect($this->dashboardFor($user->role))
            ->cookie('tl_token', $token, 60 * 24 * 7)
            ->cookie('tl_user', json_encode(['id'=>$user->id,'name'=>$user->name,'email'=>$user->email,'role'=>$user->role]), 60 * 24 * 7);
    }

    public function doRegister(Request $request)
    {
        $data = $request->validate([
            'name'     => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|min:8|confirmed',
        ]);

        $user = User::create([
            'name'     => $data['name'],
            'email'    => $data['email'],
            'password' => bcrypt($data['password']),
            'role'     => 'citizen',
        ]);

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

    private function dashboardFor(string $role): string
    {
        return match($role) {
            'officer' => '/officer/dashboard',
            'admin'   => '/admin/dashboard',
            default   => '/citizen/dashboard',
        };
    }
}
