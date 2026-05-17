// Login — standalone, no portal chrome.
import React from 'react';
import { useNavigate } from 'react-router-dom';

function LoginScreen() {
  const [showPw, setShowPw]       = React.useState(false);
  const [email, setEmail]         = React.useState('citizen@test.com');
  const [pw, setPw]               = React.useState('password');
  const [error, setError]         = React.useState('');
  const [busy, setBusy]           = React.useState(false);
  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [forgotEmail, setForgotEmail] = React.useState('');
  const [forgotSent, setForgotSent]   = React.useState(false);
  const [forgotBusy, setForgotBusy]   = React.useState(false);
  const navigate = useNavigate();
  const { login } = window.useAuth();

  const roleRedirect = (role) => ({
    citizen:      '/citizen/dashboard',
    officer:      '/officer/dashboard',
    field_officer:'/officer/dashboard',
    doc_officer:  '/officer/dashboard',
    sub_registrar:'/officer/dashboard',
    admin:        '/admin/dashboard',
  }[role] || '/citizen/dashboard');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await login(email, pw);
      navigate(roleRedirect(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickLogins = [
    { label: 'Citizen',        email: 'citizen@terraledger.gov.in',     color: '#22a559', icon: 'Home'      },
    { label: 'Field Officer',  email: 'inspector@terraledger.gov.in',   color: '#22a559', icon: 'MapPin'    },
    { label: 'Doc Officer',    email: 'docoffice@terraledger.gov.in',   color: '#7a55d6', icon: 'FileCheck' },
    { label: 'Sub-Registrar',  email: 'subregistrar@terraledger.gov.in',color: '#c97a14', icon: 'Scale'     },
    { label: 'Registrar',      email: 'registrar@terraledger.gov.in',   color: '#c97a14', icon: 'Settings'  },
  ];

  const loginAs = async (quickEmail) => {
    setBusy(true);
    setError('');
    try {
      const user = await login(quickEmail, 'TerraLedger@2026');
      navigate(roleRedirect(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex w-screen h-screen overflow-hidden" style={{background:'var(--bg)'}}>
      <div className="flex w-full h-full">

        {/* ── LEFT: Form panel ─────────────────────────────── */}
        <div className="flex flex-col w-[52%]" style={{background:'var(--bg)', minHeight:'100vh'}}>

          {/* Top bar */}
          <div className="flex items-center justify-between px-10 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:'var(--ink)', color:'#fbf9f0'}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M3 17 L9 7 L15 14 L21 5"/>
                  <circle cx="9" cy="7" r="1.2" fill="currentColor" stroke="none"/>
                  <circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none"/>
                </svg>
              </div>
              <div>
                <div className="font-display text-[18px] tracking-tight text-ink-900 leading-none">TerraLedger</div>
                <div className="text-[9.5px] text-ink-400 tracking-widest mt-0.5 font-medium">LAND REGISTRY · v2.4</div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-medium"
                 style={{background:'var(--leaf-soft)', color:'#0f3b22'}}>
              <span className="dot" style={{background:'#22a559', boxShadow:'0 0 0 3px rgba(34,165,89,0.25)'}}/>
              All systems operational
            </div>
          </div>

          {/* Form — perfectly centered */}
          <div className="flex-1 flex items-center justify-center px-10 overflow-auto">
            <div className="w-full max-w-[380px] py-8">

              <div className="mb-7">
                <h1 className="display text-[34px] text-ink-900 leading-tight tracking-tight">Welcome back</h1>
                <p className="text-[13.5px] text-ink-400 mt-1.5">Sign in to your TerraLedger portal.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Email</label>
                  <div className="relative mt-2">
                    <input className="input-field pl-10" value={email}
                           onChange={e => setEmail(e.target.value)} autoComplete="email"/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Mail" size={15}/></span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Password</label>
                    <a onClick={() => { setForgotEmail(email); setForgotOpen(true); setForgotSent(false); }}
                       className="text-[12px] text-ink-400 hover:text-ink-900 cursor-pointer underline underline-offset-2 transition-colors">Forgot?</a>
                  </div>
                  <div className="relative mt-2">
                    <input type={showPw ? 'text' : 'password'} className="input-field pl-10 pr-10"
                           value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password"/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Lock" size={15}/></span>
                    <button type="button" onClick={() => setShowPw(s => !s)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors">
                      <Icon name={showPw ? 'EyeOff' : 'Eye'} size={15}/>
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-[12.5px] text-rose-600 px-3 py-2.5 rounded-xl"
                       style={{background:'var(--red-soft)'}}>
                    <Icon name="AlertCircle" size={13}/> {error}
                  </div>
                )}

                <button type="submit" disabled={busy}
                        className="btn btn-primary w-full justify-center py-3 text-[14px]"
                        style={{opacity: busy ? 0.7 : 1}}>
                  {busy ? 'Signing in…' : <><Icon name="LogIn" size={15}/> Sign in securely</>}
                </button>
              </form>

              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px" style={{background:'var(--line)'}}/>
                <span className="text-[10.5px] text-ink-400 font-semibold tracking-wider">QUICK ACCESS</span>
                <div className="flex-1 h-px" style={{background:'var(--line)'}}/>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {quickLogins.map(q => (
                  <button key={q.label} disabled={busy}
                          onClick={() => loginAs(q.email)}
                          className="flex flex-col items-center gap-2 py-3.5 px-2 rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98]"
                          style={{background:'var(--surface)', border:`1.5px solid ${q.color}30`}}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                         style={{background:`${q.color}15`, color:q.color}}>
                      <Icon name={q.icon} size={18}/>
                    </div>
                    <div>
                      <div className="text-[12.5px] font-semibold text-ink-900">{q.label}</div>
                      <div className="text-[10px] text-ink-400 mt-0.5">Click to enter</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Stats strip — pinned to bottom */}
          <div className="shrink-0 border-t px-10 py-4" style={{borderColor:'var(--line)'}}>
            <div className="grid grid-cols-4 gap-4">
              {[
                { v:'2.1M',   l:'Properties' },
                { v:'₹84 Cr', l:'Tax YTD' },
                { v:'12,419', l:'Officers' },
                { v:'99.97%', l:'Uptime' },
              ].map((s,i) => (
                <div key={i} className="text-center">
                  <div className="display text-[20px] text-ink-900 leading-none">{s.v}</div>
                  <div className="text-[10.5px] text-ink-400 mt-1">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT: Aerial visual panel ───────────────────── */}
        <div className="flex-1 relative overflow-hidden" style={{minHeight:'100vh'}}>
          <Aerial variant={2} parcel={true} className="absolute inset-0" style={{width:'100%',height:'100%'}}/>
          <div className="absolute inset-0" style={{background:'linear-gradient(160deg, rgba(14,24,18,0.18) 0%, rgba(14,24,18,0.72) 100%)'}}/>

          {/* Live badge */}
          <div className="absolute top-8 left-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[11.5px] font-medium"
                 style={{background:'rgba(255,255,255,0.12)', backdropFilter:'blur(8px)', color:'#fff', border:'1px solid rgba(255,255,255,0.2)'}}>
              <span className="dot" style={{background:'#22a559', boxShadow:'0 0 0 3px rgba(34,165,89,0.3)'}}/>
              Live cadastral overlay
              <span className="font-mono text-white/60 ml-1">12.97°N 77.64°E</span>
            </div>
          </div>

          {/* Bottom hero text */}
          <div className="absolute bottom-10 left-8 right-8">
            <Tag color="#22a559">Digital Public Infrastructure · Pilot v2.4</Tag>
            <h2 className="display text-[48px] text-white leading-[1.05] tracking-tight mt-5">
              One <span className="display-italic">trusted</span> ledger<br/>for every plot of land.
            </h2>
            <p className="text-[14px] text-white/70 mt-4 leading-relaxed max-w-[420px]">
              Connecting citizens, officers, and administrators on a single tamper-evident land registry — from ownership mutations to drone-verified boundaries.
            </p>
          </div>
        </div>

      </div>

      {/* Forgot password modal */}
      {forgotOpen && (
        <>
          <div className="fixed inset-0 z-50" style={{background:'rgba(14,24,18,0.5)', backdropFilter:'blur(4px)'}}
               onClick={() => setForgotOpen(false)}/>
          <div className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] rounded-3xl overflow-hidden"
               style={{background:'var(--surface)', border:'1px solid var(--line)', boxShadow:'0 40px 80px -20px rgba(14,24,18,0.4)'}}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b" style={{borderColor:'var(--line)'}}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--ink)', color:'#fbf9f0'}}>
                  <Icon name="KeyRound" size={16}/>
                </div>
                <div>
                  <div className="text-[16px] font-semibold text-ink-900">Reset password</div>
                  <div className="text-[11.5px] text-ink-400 mt-0.5">We'll send a reset link to your email</div>
                </div>
              </div>
              <button onClick={() => setForgotOpen(false)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>

            <div className="p-6">
              {forgotSent ? (
                <div className="flex flex-col items-center text-center py-4 gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                       style={{background:'var(--leaf-soft)', color:'#22a559'}}>
                    <Icon name="MailCheck" size={26}/>
                  </div>
                  <div>
                    <div className="text-[16px] font-semibold text-ink-900">Request received</div>
                    <div className="text-[13px] text-ink-500 mt-1.5 leading-relaxed">
                      If <span className="font-mono text-ink-900">{forgotEmail}</span> is registered,
                      a reset link will arrive within a few minutes.
                    </div>
                    <div className="text-[12px] text-ink-400 mt-2 leading-relaxed">
                      No email? Check spam, or verify you used the correct address.
                    </div>
                  </div>
                  <button onClick={() => setForgotOpen(false)} className="btn btn-primary w-full justify-center mt-2">
                    Back to sign in
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Email address</label>
                    <div className="relative mt-2">
                      <input className="input-field pl-10" value={forgotEmail}
                             onChange={e => setForgotEmail(e.target.value)}
                             placeholder="you@example.com" autoFocus/>
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Mail" size={15}/></span>
                    </div>
                    <div className="text-[11.5px] text-ink-400 mt-2">
                      Enter the email linked to your Aadhaar-verified account.
                    </div>
                  </div>
                  <div className="flex gap-2.5 mt-5">
                    <button onClick={() => setForgotOpen(false)} className="btn flex-1 justify-center">
                      Cancel
                    </button>
                    <button disabled={!forgotEmail.trim() || forgotBusy}
                            onClick={async () => {
                              setForgotBusy(true);
                              try {
                                await fetch('/api/forgot-password', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                                  body: JSON.stringify({ email: forgotEmail.trim() }),
                                });
                              } catch (_) {}
                              setForgotBusy(false);
                              setForgotSent(true);
                            }}
                            className="btn btn-primary flex-1 justify-center"
                            style={!forgotEmail.trim() ? {opacity:.5} : {}}>
                      {forgotBusy ? 'Sending…' : <><Icon name="Send" size={13}/> Send reset link</>}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

window.LoginScreen = LoginScreen;
