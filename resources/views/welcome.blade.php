@extends('layouts.public')
@section('title', 'TerraLedger — One trusted ledger for every plot of land')

@section('content')

{{-- Hero --}}
<section class="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
  <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-8"
       style="background:var(--leaf-soft);color:#0f3b22;letter-spacing:1px;">
    <span class="w-1.5 h-1.5 rounded-full" style="background:#22a559;box-shadow:0 0 0 3px rgba(34,165,89,0.3);display:inline-block;"></span>
    DIGITAL PUBLIC INFRASTRUCTURE · PILOT v2.4
  </div>

  <h1 style="font-family:'Instrument Serif',serif;font-size:clamp(48px,7vw,80px);line-height:1.05;letter-spacing:-2px;color:var(--ink);margin-bottom:24px;">
    One <em>trusted</em> ledger<br>for every plot of land.
  </h1>

  <p style="font-size:18px;color:var(--mute);max-width:560px;margin:0 auto 40px;line-height:1.7;">
    Connecting citizens, officers, and administrators on a single tamper-evident
    land registry — from ownership mutations to drone-verified boundaries.
  </p>

  <div class="flex items-center justify-center gap-3 flex-wrap">
    <a href="/register" style="display:inline-flex;align-items:center;gap:8px;padding:14px 28px;background:var(--ink);color:#fbf9f0;border-radius:999px;font-size:15px;font-weight:600;text-decoration:none;">
      Get started free →
    </a>
    <a href="/login" style="display:inline-flex;align-items:center;gap:8px;padding:14px 28px;border:1.5px solid var(--line);border-radius:999px;font-size:15px;font-weight:500;color:var(--ink);text-decoration:none;">
      Sign in to portal
    </a>
  </div>
</section>

{{-- Stats strip --}}
<section style="border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--surface);">
  <div class="max-w-6xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
    @foreach([['2.1M','Properties registered'],['₹84 Cr','Tax collected YTD'],['12,419','Active officers'],['99.97%','System uptime']] as [$v,$l])
      <div>
        <div style="font-family:'Instrument Serif',serif;font-size:36px;color:var(--ink);line-height:1;">{{ $v }}</div>
        <div style="font-size:12.5px;color:var(--mute);margin-top:6px;">{{ $l }}</div>
      </div>
    @endforeach
  </div>
</section>

{{-- Features --}}
<section class="max-w-6xl mx-auto px-6 py-20">
  <div class="text-center mb-14">
    <h2 style="font-family:'Instrument Serif',serif;font-size:44px;letter-spacing:-1px;color:var(--ink);">
      Built for every stakeholder
    </h2>
    <p style="font-size:15px;color:var(--mute);margin-top:10px;">Three portals. One unified registry.</p>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
    @foreach([
      ['#22a559','Home','Citizen Portal','View your properties, file mutations, pay taxes, raise disputes, and download documents — all in one place.'],
      ['#2b6dd0','Shield','Officer Portal','Manage mutation queues, verify documents, conduct field inspections, and monitor fraud signals in real time.'],
      ['#c97a14','Settings','Admin Portal','System-wide analytics, zone management, user governance, tax engine, auction scheduling, and feature flag control.'],
    ] as [$color,$icon,$title,$desc])
      <div style="border:1.5px solid var(--line);border-radius:20px;padding:28px;background:var(--surface);">
        <div style="width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:{{ $color }}18;margin-bottom:16px;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="{{ $color }}" stroke-width="1.8" stroke-linecap="round">
            @if($icon==='Home')
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/>
            @elseif($icon==='Shield')
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            @else
              <circle cx="12" cy="12" r="3"/><path d="M19.07 4.93A10 10 0 0 0 4.93 19.07"/>
            @endif
          </svg>
        </div>
        <h3 style="font-size:17px;font-weight:700;color:var(--ink);margin-bottom:8px;">{{ $title }}</h3>
        <p style="font-size:13.5px;color:var(--mute);line-height:1.65;">{{ $desc }}</p>
        <a href="/login" style="display:inline-flex;align-items:center;gap:6px;margin-top:18px;font-size:13px;font-weight:600;color:{{ $color }};text-decoration:none;">
          Access portal →
        </a>
      </div>
    @endforeach
  </div>
</section>

{{-- Tech stack --}}
<section style="background:var(--surface);border-top:1px solid var(--line);border-bottom:1px solid var(--line);">
  <div class="max-w-6xl mx-auto px-6 py-12">
    <div class="text-center mb-10">
      <h2 style="font-family:'Instrument Serif',serif;font-size:36px;letter-spacing:-1px;color:var(--ink);">Built on modern infrastructure</h2>
    </div>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      @foreach([
        ['Laravel 13','PHP Framework','#f9322c'],
        ['React 18','Frontend UI','#61dafb'],
        ['Supabase','PostgreSQL DB','#3ecf8e'],
        ['MongoDB Atlas','Document Store','#4db33d'],
      ] as [$name,$role,$color])
        <div style="padding:20px;border-radius:16px;border:1.5px solid var(--line);text-align:center;">
          <div style="width:10px;height:10px;border-radius:50%;background:{{ $color }};margin:0 auto 10px;"></div>
          <div style="font-size:14px;font-weight:700;color:var(--ink);">{{ $name }}</div>
          <div style="font-size:11.5px;color:var(--mute);margin-top:3px;">{{ $role }}</div>
        </div>
      @endforeach
    </div>
  </div>
</section>

{{-- CTA --}}
<section class="max-w-6xl mx-auto px-6 py-20 text-center">
  <h2 style="font-family:'Instrument Serif',serif;font-size:48px;letter-spacing:-1.5px;color:var(--ink);margin-bottom:16px;">
    Ready to access your records?
  </h2>
  <p style="font-size:15px;color:var(--mute);margin-bottom:36px;">Create an account or sign in to your existing portal.</p>
  <div class="flex items-center justify-center gap-3">
    <a href="/register" style="padding:14px 32px;background:var(--ink);color:#fbf9f0;border-radius:999px;font-size:15px;font-weight:600;text-decoration:none;">
      Create account
    </a>
    <a href="/login" style="padding:14px 32px;border:1.5px solid var(--line);border-radius:999px;font-size:15px;font-weight:500;color:var(--ink);text-decoration:none;">
      Sign in
    </a>
  </div>
</section>

@endsection
