<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TerraLedger</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link href="https://api.fontshare.com/v2/css?f[]=satoshi@500,700,900&display=swap" rel="stylesheet">
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  @viteReactRefresh
  @vite(['resources/css/app.css', 'resources/js/app.jsx'])

  <script>
    @auth
      (function() {
        var token = "{{ request()->cookie('tl_token') ?? '' }}";
        var user  = {
          id:    {{ Auth::user()->id }},
          name:  "{{ addslashes(Auth::user()->name) }}",
          email: "{{ addslashes(Auth::user()->email) }}",
          role:  "{{ Auth::user()->role }}"
        };
        if (token) localStorage.setItem('tl_token', token);
        localStorage.setItem('tl_user', JSON.stringify(user));
      })();
    @endauth
  </script>
</head>
<body class="antialiased font-sans">
  <div id="root"></div>
</body>
</html>
