@extends('layouts.public')
@section('title', 'Create account — TerraLedger')

@section('content')
<div class="flex items-center justify-center min-h-[calc(100vh-73px)] px-4 py-12">
  <div style="width:100%;max-width:420px;">

    <div class="text-center mb-8">
      <h1 style="font-family:'Instrument Serif',serif;font-size:38px;letter-spacing:-1px;color:var(--ink);line-height:1.1;">Create account</h1>
      <p style="font-size:14px;color:var(--mute);margin-top:8px;">Register for your TerraLedger citizen portal.</p>
    </div>

    @if($errors->any())
      <div style="background:var(--red-soft);border:1px solid rgba(181,50,36,0.2);border-radius:14px;padding:12px 16px;margin-bottom:20px;font-size:13px;color:var(--red);">
        {{ $errors->first() }}
      </div>
    @endif

    <form method="POST" action="/register" style="background:var(--surface);border:1.5px solid var(--line);border-radius:24px;padding:32px;">
      @csrf

      <div style="margin-bottom:18px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Full name</label>
        <input type="text" name="name" value="{{ old('name') }}" required placeholder="Your full name"
               pattern="[a-zA-Z\s'\-\.]+" title="Name must contain only letters — no numbers allowed."
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div style="margin-bottom:18px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Email</label>
        <input type="text" name="email" value="{{ old('email') }}" required placeholder="you@example.com"
               pattern="[^\d]+@[^\d]+\.[^\d]{2,}" title="Email must be valid and must not contain numbers."
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div style="margin-bottom:18px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Password</label>
        <input type="password" name="password" required minlength="8" placeholder="Min. 8 characters"
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div style="margin-bottom:18px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Confirm password</label>
        <input type="password" name="password_confirmation" required placeholder="Repeat password"
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
      </div>

      <div style="margin-bottom:28px;">
        <label style="font-size:11px;font-weight:700;color:var(--mute);letter-spacing:2px;text-transform:uppercase;">Department ID / Invite code <span style="font-weight:400;text-transform:none;letter-spacing:0">(optional)</span></label>
        <input type="text" name="invite_code" value="{{ old('invite_code') }}" placeholder="e.g. TLEDGR-OFFICER-2026"
               style="width:100%;margin-top:8px;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);font-size:14px;color:var(--ink);outline:none;box-sizing:border-box;">
        <p style="font-size:11.5px;color:var(--mute);margin-top:6px;">Government staff enter your department invite code to register as an officer.</p>
      </div>

      <button type="submit"
              style="width:100%;padding:13px;background:var(--ink);color:#fbf9f0;border:none;border-radius:999px;font-size:14px;font-weight:600;cursor:pointer;">
        Create account →
      </button>
    </form>

    <p style="text-align:center;font-size:13px;color:var(--mute);margin-top:20px;">
      Already have an account? <a href="/login" style="color:var(--ink);font-weight:600;text-decoration:none;">Sign in</a>
    </p>

  </div>
</div>
@endsection
