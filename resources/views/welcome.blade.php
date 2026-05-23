@extends('layouts.public')
@section('title', 'TerraLedger — One trusted ledger for every plot of land')

@section('content')

<style>
  .hero-grid {
    background-image:
      linear-gradient(rgba(14,24,18,0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(14,24,18,0.04) 1px, transparent 1px);
    background-size: 48px 48px;
  }
  .glow-green {
    background: radial-gradient(ellipse 60% 40% at 50% 0%, rgba(34,165,89,0.12) 0%, transparent 70%);
  }
  .stat-card {
    background: var(--surface);
    border: 1.5px solid var(--line);
    border-radius: 20px;
    padding: 28px 24px;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }
  .stat-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 40px -12px rgba(14,24,18,0.12);
  }
  .portal-card {
    background: var(--surface);
    border: 1.5px solid var(--line);
    border-radius: 24px;
    padding: 36px 32px;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    position: relative;
    overflow: hidden;
  }
  .portal-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 20px 60px -16px rgba(14,24,18,0.15);
  }
  .portal-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 3px;
    border-radius: 24px 24px 0 0;
  }
  .portal-card.green::before  { background: linear-gradient(90deg, #22a559, #16c768); }
  .portal-card.blue::before   { background: linear-gradient(90deg, #2b6dd0, #4a90e2); }
  .portal-card.amber::before  { background: linear-gradient(90deg, #c97a14, #f5a623); }
  .badge-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.5px;
    border: 1px solid rgba(34,165,89,0.25);
    background: rgba(34,165,89,0.08);
    color: #0f5e2e;
  }
  .tech-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 18px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 600;
    border: 1.5px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    white-space: nowrap;
  }
  .cta-primary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 15px 32px;
    background: var(--ink);
    color: #fbf9f0;
    border-radius: 999px;
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.15s;
  }
  .cta-primary:hover { opacity: 0.88; }
  .cta-secondary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 15px 32px;
    border: 1.5px solid var(--line-2);
    border-radius: 999px;
    font-size: 15px;
    font-weight: 500;
    color: var(--ink);
    text-decoration: none;
    background: var(--surface);
    transition: border-color 0.15s;
  }
  .cta-secondary:hover { border-color: var(--ink); }
  .marquee-track {
    display: flex;
    gap: 12px;
    animation: marquee 28s linear infinite;
    width: max-content;
  }
  @keyframes marquee {
    from { transform: translateX(0); }
    to   { transform: translateX(-50%); }
  }
</style>

{{-- ── HERO ─────────────────────────────────────────────────────────────────── --}}
<section class="hero-grid glow-green" style="padding: 100px 24px 90px; text-align: center; position: relative;">

  <div style="max-width: 860px; margin: 0 auto;">

    <div style="margin-bottom: 28px;">
      <span class="badge-pill">
        <span style="width:7px;height:7px;border-radius:50%;background:#22a559;box-shadow:0 0 0 3px rgba(34,165,89,0.3);display:inline-block;flex-shrink:0;"></span>
        DIGITAL PUBLIC INFRASTRUCTURE &nbsp;·&nbsp; PILOT v2.4
      </span>
    </div>

    <h1 style="font-family:'Instrument Serif',serif;font-size:clamp(52px,8vw,88px);line-height:1.02;letter-spacing:-3px;color:var(--ink);margin:0 0 28px;">
      One <em>trusted</em> ledger<br>for every plot of land.
    </h1>

    <p style="font-size:18px;color:var(--mute);max-width:580px;margin:0 auto 44px;line-height:1.75;">
      Connecting citizens, officers, and administrators on a single tamper-evident
      land registry — from ownership mutations to drone-verified boundaries.
    </p>

    <div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;">
      <a href="/register" class="cta-primary">Get started free →</a>
      <a href="/login"    class="cta-secondary">Sign in to portal</a>
    </div>

    {{-- floating trust badges --}}
    <div style="display:flex;align-items:center;justify-content:center;gap:24px;margin-top:52px;flex-wrap:wrap;">
      @foreach([['🔒','End-to-end encrypted'],['⚡','Real-time sync'],['🏛️','Govt. compliant'],['📱','Mobile ready']] as [$icon,$label])
        <div style="display:flex;align-items:center;gap:7px;font-size:13px;color:var(--mute);font-weight:500;">
          <span>{{ $icon }}</span> {{ $label }}
        </div>
      @endforeach
    </div>

  </div>
</section>

{{-- ── STATS STRIP ─────────────────────────────────────────────────────────── --}}
<section style="border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--surface);">
  <div style="max-width:960px;margin:0 auto;padding:0 24px;">
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0;">
      @foreach([
        ['2.1M','Properties registered','#22a559'],
        ['₹84 Cr','Tax collected YTD','#2b6dd0'],
        ['12,419','Active officers','#c97a14'],
        ['99.97%','System uptime','#7a55d6'],
      ] as [$v,$l,$c])
        <div style="padding:36px 24px;text-align:center;border-right:1px solid var(--line);">
          <div style="font-family:'Instrument Serif',serif;font-size:40px;color:{{ $c }};line-height:1;letter-spacing:-1px;">{{ $v }}</div>
          <div style="font-size:12.5px;color:var(--mute);margin-top:8px;font-weight:500;letter-spacing:0.3px;">{{ $l }}</div>
        </div>
      @endforeach
    </div>
  </div>
</section>


{{-- ── FEATURE HIGHLIGHTS ───────────────────────────────────────────────────── --}}
<section style="background:var(--surface);border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:80px 24px;">
  <div style="max-width:1060px;margin:0 auto;">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center;">
      <div>
        <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:var(--mute);margin-bottom:14px;">WHY TERRALEDGER</div>
        <h2 style="font-family:'Instrument Serif',serif;font-size:42px;letter-spacing:-1.5px;color:var(--ink);margin:0 0 20px;line-height:1.1;">The infrastructure<br>land records deserve</h2>
        <p style="font-size:15px;color:var(--mute);line-height:1.75;margin:0 0 36px;">Built from the ground up for Indian land administration — multi-role workflows, Aadhaar-linked ownership, and Razorpay-integrated tax collection.</p>
        <div style="display:flex;flex-direction:column;gap:16px;">
          @foreach([
            ['#22a559','Tamper-evident audit trail — every action logged to MongoDB'],
            ['#2b6dd0','End-to-end mutation workflow with 6-stage verification'],
            ['#c97a14','Integrated fraud detection with real-time flagging'],
            ['#7a55d6','Razorpay payments with automated receipt generation'],
          ] as [$c,$text])
            <div style="display:flex;align-items:flex-start;gap:12px;">
              <div style="width:20px;height:20px;border-radius:6px;background:{{ $c }}18;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="{{ $c }}" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
              <span style="font-size:14px;color:var(--ink-2);line-height:1.55;">{{ $text }}</span>
            </div>
          @endforeach
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
        @foreach([
          ['Mutation Tracking','6-stage workflow','#22a559'],
          ['Tax Collection','Razorpay integrated','#2b6dd0'],
          ['Fraud Monitor','AI-powered flags','#c97a14'],
          ['Dispute Resolution','Officer reviewed','#7a55d6'],
          ['Marketplace','Property listings','#22a559'],
          ['Audit Logs','MongoDB backed','#2b6dd0'],
        ] as [$title,$sub,$c])
          <div style="background:var(--bg);border:1.5px solid var(--line);border-radius:16px;padding:20px;">
            <div style="width:8px;height:8px;border-radius:50%;background:{{ $c }};margin-bottom:10px;"></div>
            <div style="font-size:13.5px;font-weight:700;color:var(--ink);margin-bottom:4px;">{{ $title }}</div>
            <div style="font-size:12px;color:var(--mute);">{{ $sub }}</div>
          </div>
        @endforeach
      </div>
    </div>
  </div>
</section>

{{-- ── TECH STACK MARQUEE ───────────────────────────────────────────────────── --}}
<section style="padding:64px 0;overflow:hidden;border-bottom:1px solid var(--line);">
  <div style="text-align:center;margin-bottom:36px;">
    <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:var(--mute);">BUILT ON MODERN INFRASTRUCTURE</div>
  </div>
  <div style="overflow:hidden;mask-image:linear-gradient(90deg,transparent,black 15%,black 85%,transparent);">
    <div class="marquee-track">
      @php
        $techs = [
          ['Laravel 13','PHP Framework','#f9322c'],
          ['React 18','Frontend UI','#61dafb'],
          ['Supabase','PostgreSQL DB','#3ecf8e'],
          ['MongoDB Atlas','Document Store','#4db33d'],
          ['Vite 8','Build Tool','#bd34fe'],
          ['Razorpay','Payments','#072654'],
          ['TailwindCSS','Styling','#38bdf8'],
          ['Sanctum','API Auth','#f9322c'],
        ];
      @endphp
      @foreach(array_merge($techs, $techs) as [$name,$role,$color])
        <span class="tech-pill">
          <span style="width:8px;height:8px;border-radius:50%;background:{{ $color }};flex-shrink:0;"></span>
          <span style="font-weight:700;">{{ $name }}</span>
          <span style="color:var(--mute);font-weight:400;">{{ $role }}</span>
        </span>
      @endforeach
    </div>
  </div>
</section>

{{-- ── CTA ──────────────────────────────────────────────────────────────────── --}}
<section style="max-width:700px;margin:0 auto;padding:100px 24px;text-align:center;">
  <div style="font-size:12px;font-weight:700;letter-spacing:2px;color:var(--mute);margin-bottom:20px;">GET STARTED TODAY</div>
  <h2 style="font-family:'Instrument Serif',serif;font-size:clamp(40px,6vw,60px);letter-spacing:-2px;color:var(--ink);margin:0 0 20px;line-height:1.05;">
    Ready to access<br>your records?
  </h2>
  <p style="font-size:15px;color:var(--mute);margin:0 0 44px;line-height:1.7;">
    Create a free account or sign in to your existing portal.<br>No paperwork. No queues. Just your land, online.
  </p>
  <div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;">
    <a href="/register" class="cta-primary">Create account →</a>
    <a href="/login"    class="cta-secondary">Sign in</a>
  </div>
</section>

@endsection
