@extends('layouts.public')
@section('title', 'Sign in — TerraLedger')

@section('content')
<div class="flex items-center justify-center min-h-[calc(100vh-73px)] px-4 py-12">
  <div style="width:100%;max-width:420px;">

    <div class="text-center mb-8">
      <h1 style="font-family:'Instrument Serif',serif;font-size:38px;letter-spacing:-1px;color:var(--ink);line-height:1.1;">Welcome back</h1>
      <p style="font-size:14px;color:var(--mute);margin-top:8px;">Sign in to your TerraLedger portal.</p>
    </div>

    {{-- Errors --}}
    @if($errors->any())
      <div style="background:var(--red-soft);border:1px solid rgba(181,50,36,0.2);border-radius:14px;padding:12px 16px;margin-bottom:20px;font-size:13px;color:var(--red);">
        {{ $errors->first() }}
      </div>
    @endif

    <form method="POST" action="/login" style="background:var(--surface);border:1.5px solid var(--line);border-radius:24px;padding:32px;">
      @csrf

      <div style="margin-bottom:18px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Email</label>
        <input type="email" name="email" value="{{ old('email','citizen@test.com') }}" required
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div style="margin-bottom:24px;">
        <div class="flex items-center justify-between">
          <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Password</label>
          <a href="#" style="font-size:12px;color:var(--mute);text-decoration:underline;">Forgot?</a>
        </div>
        <input type="password" name="password" value="password" required
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div class="flex items-center gap-2" style="margin-bottom:24px;">
        <input type="checkbox" name="remember" id="remember" style="width:16px;height:16px;accent-color:var(--ink);">
        <label for="remember" style="font-size:13px;color:var(--mute);">Remember me</label>
      </div>

      <button type="submit"
              style="width:100%;padding:13px;background:var(--ink);color:#fbf9f0;border:none;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;letter-spacing:0.2px;">
        Sign in securely →
      </button>
    </form>

    {{-- Quick access --}}
    <div style="margin-top:24px;">
      <div style="text-align:center;font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;margin-bottom:12px;">QUICK ACCESS (DEMO)</div>
      <div class="grid grid-cols-3 gap-2.5">
        @foreach([['Citizen','citizen@test.com','#22a559'],['Officer','officer@test.com','#2b6dd0'],['Admin','admin@test.com','#c97a14']] as [$label,$email,$color])
          <form method="POST" action="/login">
            @csrf
            <input type="hidden" name="email" value="{{ $email }}">
            <input type="hidden" name="password" value="password">
            <button type="submit"
                    style="width:100%;padding:12px 8px;border-radius:16px;border:1.5px solid {{ $color }}30;background:var(--bg);cursor:pointer;">
              <div style="font-size:12.5px;font-weight:600;color:var(--ink);">{{ $label }}</div>
              <div style="font-size:10px;color:var(--mute);margin-top:3px;">Click to enter</div>
            </button>
          </form>
        @endforeach
      </div>
    </div>

    <p style="text-align:center;font-size:13px;color:var(--mute);margin-top:20px;">
      No account? <a href="/register" style="color:var(--ink);font-weight:600;text-decoration:none;">Register here</a>
    </p>

  </div>
</div>
@endsection
