<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>@yield('title', 'TerraLedger') — Land Registry</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  @vite(['resources/css/app.css'])
</head>
<body style="background:var(--bg);color:var(--ink);font-family:Inter,sans-serif;">

  {{-- Nav --}}
  <nav style="border-bottom:1px solid var(--line);background:var(--bg);" class="sticky top-0 z-50">
    <div class="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
      <a href="/" class="flex items-center gap-2.5 no-underline">
        <div class="w-8 h-8 rounded-lg flex items-center justify-center" style="background:var(--ink);color:#fbf9f0;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <path d="M3 17 L9 7 L15 14 L21 5"/>
            <circle cx="9" cy="7" r="1.2" fill="currentColor" stroke="none"/>
            <circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none"/>
          </svg>
        </div>
        <div>
          <div style="font-family:'Instrument Serif',serif;font-size:18px;letter-spacing:-0.5px;color:var(--ink);line-height:1;">TerraLedger</div>
          <div style="font-size:9px;color:var(--mute);letter-spacing:3px;margin-top:2px;">LAND REGISTRY · v2.4</div>
        </div>
      </a>
      <div class="flex items-center gap-3">
        @auth
          <a href="{{ url($loop ?? '/citizen/dashboard') }}"
             style="font-size:13.5px;font-weight:600;color:var(--ink);text-decoration:none;padding:8px 16px;border-radius:999px;border:1.5px solid var(--line);">
            Dashboard →
          </a>
        @else
          <a href="/login" style="font-size:13.5px;font-weight:500;color:var(--mute);text-decoration:none;">Sign in</a>
          <a href="/register" style="font-size:13.5px;font-weight:600;color:#fbf9f0;text-decoration:none;padding:8px 18px;border-radius:999px;background:var(--ink);">
            Get started
          </a>
        @endauth
      </div>
    </div>
  </nav>

  @yield('content')

  {{-- Footer --}}
  <footer style="border-top:1px solid var(--line);margin-top:80px;">
    <div class="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between flex-wrap gap-4">
      <div style="font-size:13px;color:var(--mute);">© {{ date('Y') }} TerraLedger · Digital Public Infrastructure</div>
      <div class="flex gap-6">
        @foreach(['Privacy','Terms','Support'] as $link)
          <a href="#" style="font-size:13px;color:var(--mute);text-decoration:none;">{{ $link }}</a>
        @endforeach
      </div>
    </div>
  </footer>

</body>
</html>
