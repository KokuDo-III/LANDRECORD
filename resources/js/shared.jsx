// Shared shell: Sidebar, TopBar, status badges, screen frame, mini charts.
// @refresh reset
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
if (import.meta.hot) import.meta.hot.decline();

// ── Auth helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('tl_token'); }
function setToken(t) { t ? localStorage.setItem('tl_token', t) : localStorage.removeItem('tl_token'); }

function apiFetch(url, opts = {}) {
  const token = getToken();
  return fetch(url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
}

function useApi(endpoint, defaultData) {
  const [data, setData] = useState(defaultData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiFetch(endpoint)
      .then(r => {
        if (r.status === 401) throw new Error('unauthenticated');
        return r.json();
      })
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [endpoint]);

  return { data, loading, error };
}

function useAuth() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tl_user')); } catch { return null; }
  });

  const login = useCallback(async (email, password) => {
    const r = await apiFetch('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!r.ok) { const d = await r.json(); throw new Error(d.message || 'Login failed'); }
    const d = await r.json();
    setToken(d.token);
    localStorage.setItem('tl_user', JSON.stringify(d.user));
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(async () => {
    await apiFetch('/api/logout', { method: 'POST' });
    setToken(null);
    localStorage.removeItem('tl_user');
    setUser(null);
  }, []);

  return { user, login, logout, isLoggedIn: !!user };
}

function apiFetchFormData(url, formData) {
  const token = getToken();
  return fetch(url, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    body: formData,
  });
}

async function downloadDoc(id, name) {
  try {
    const token = getToken();
    const r = await fetch(`/api/documents/${id}/download`, {
      headers: {
        'Accept': '*/*',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    });
    if (!r.ok) throw new Error('File not found');
    const blob = await r.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    alert('Download failed: ' + e.message);
  }
}

// Expose on window so screens (non-module JSX) can access them
window.useApi = useApi;
window.useAuth = useAuth;
window.apiFetch = apiFetch;
window.apiFetchFormData = apiFetchFormData;
window.downloadDoc = downloadDoc;

// Light cream/forest theme. Each portal uses the same chrome with role-specific nav.

const NAV = {
  citizen: {
    role: 'CITIZEN',
    accent: '#22a559',
    user: { name: 'Citizen', sub: 'Citizen · Portal', initials: 'C' },
    sections: [
      { label: 'Records', items: [
        { name:'Dashboard',     icon:'LayoutDashboard', key:'dashboard',  path:'/citizen/dashboard' },
        { name:'My Properties', icon:'Home',            key:'properties', path:'/citizen/properties' },
        { name:'Documents',     icon:'FileText',        key:'documents',  path:'/citizen/documents' },
      ]},
      { label: 'Finance', items: [
        { name:'Pay Taxes',  icon:'CreditCard',     key:'taxes',     path:'/citizen/taxes' },
        { name:'Receipts',   icon:'Receipt',        key:'receipts',  path:'/citizen/receipts' },
      ]},
      { label: 'Governance', items: [
        { name:'Mutations',    icon:'GitPullRequest', key:'mutations',    path:'/citizen/mutations' },
        { name:'Disputes',     icon:'Scale',          key:'disputes',     path:'/citizen/disputes' },
        { name:'Marketplace',  icon:'Store',          key:'marketplace',  path:'/citizen/marketplace' },
      ]},
    ]
  },
  officer: {
    role: 'OFFICER',
    accent: '#2b6dd0',
    user: { name: 'Officer', sub: 'Officer · Portal', initials: 'O' },
    sections: [
      { label: 'Workload', items: [
        { name:'Dashboard',      icon:'LayoutDashboard', key:'dashboard', path:'/officer/dashboard' },
        { name:'Mutation Queue', icon:'GitPullRequest',  key:'mutations', path:'/officer/mutations' },
        { name:'Disputes',       icon:'Scale',           key:'disputes',  path:'/officer/disputes' },
      ]},
      { label: 'Verification', items: [
        { name:'New Registrations', icon:'ClipboardList', key:'registrations', path:'/officer/registrations' },
        { name:'Document Review',   icon:'FileCheck',     key:'docs',          path:'/officer/docs' },
        { name:'Field Visits',      icon:'MapPin',        key:'visits',        path:'/officer/visits' },
      ]},
      { label: 'Risk', items: [
        { name:'Fraud Monitor', icon:'ShieldAlert', key:'fraud', path:'/officer/fraud', badge:'bad' },
      ]},
    ]
  },
  admin: {
    role: 'ADMIN',
    accent: '#c97a14',
    user: { name: 'Sonal Kapoor', sub: 'Super Admin · HQ', initials: 'SK' },
    sections: [
      { label: 'Overview', items: [
        { name:'Dashboard',  icon:'LayoutDashboard', key:'dashboard',  path:'/admin/dashboard' },
        { name:'Analytics',  icon:'BarChart3',       key:'analytics',  path:'/admin/analytics' },
      ]},
      { label: 'Records', items: [
        { name:'Properties', icon:'Database',        key:'properties', path:'/admin/properties' },
        { name:'Zones',      icon:'Map',             key:'zones',      path:'/admin/zones' },
        { name:'Users',      icon:'Users',           key:'users',      path:'/admin/users' },
      ]},
      { label: 'Operations', items: [
        { name:'Tax Engine', icon:'Calculator',      key:'tax',        path:'/admin/tax' },
        { name:'Escalations', icon:'AlertTriangle',   key:'escalations', path:'/admin/escalations', badge:'bad' },
        { name:'Auctions',   icon:'Gavel',           key:'auctions',   path:'/admin/auctions', count: 5 },
      ]},
      { label: 'System', items: [
        { name:'Audit Log',  icon:'ScrollText',      key:'audit',      path:'/admin/audit' },
        { name:'Settings',   icon:'Settings',        key:'settings',   path:'/admin/settings' },
      ]},
    ]
  },
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative w-9 h-9 rounded-xl flex items-center justify-center"
           style={{background:'var(--ink)', color:'#fbf9f0'}}>
        {/* Custom monogram glyph */}
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 17 L9 7 L15 14 L21 5"/>
          <circle cx="9" cy="7" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="15" cy="14" r="1.2" fill="currentColor" stroke="none"/>
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <div className="font-display text-[19px] tracking-tight text-ink-900">TerraLedger</div>
        <div className="text-[10.5px] text-ink-500 -mt-0.5 font-medium tracking-wide">Land Registry · v2.4</div>
      </div>
    </div>
  );
}

function RolePill({ role, color }) {
  return (
    <div className="inline-flex items-center gap-1.5 mx-3 mt-1 px-2.5 py-1.5 rounded-full text-[10px] font-bold tracking-[0.18em]"
         style={{background:'var(--surface)', border:'1px solid var(--line-2)', color: 'var(--ink-2)'}}>
      <span className="dot" style={{background: color, boxShadow:`0 0 0 3px ${color}33`}}/>
      {role} · PORTAL
    </div>
  );
}

function Sidebar({ portal='citizen', activeKey }) {
  const cfg = NAV[portal];
  const { logout } = window.useAuth ? window.useAuth() : { logout: () => {} };
  const navigate = useNavigate();
  const homeRoute = { citizen: '/citizen/dashboard', officer: '/officer/dashboard', admin: '/admin/analytics' }[portal] || '/login';
  const storedUser = React.useMemo(() => {
    try { return JSON.parse(localStorage.getItem('tl_user')); } catch { return null; }
  }, []);
  const displayName = storedUser?.name || cfg.user.name;
  const displaySub  = storedUser ? `${storedUser.role} · ${storedUser.zone || 'Bengaluru'}` : cfg.user.sub;
  const initials = displayName.split(' ').map(w => w[0]).slice(0,2).join('');

  const [flags, setFlags] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tl_flags')) || {}; } catch { return {}; }
  });
  useEffect(() => {
    const handler = (e) => setFlags(e.detail || {});
    window.addEventListener('tl:flags-updated', handler);
    return () => window.removeEventListener('tl:flags-updated', handler);
  }, []);
  const FLAG_GATE = { fraud: 'fraud_detection', auctions: 'auction_module' };

  const [ledgerStat, setLedgerStat] = useState('Ledger online');
  useEffect(() => {
    if (portal !== 'admin') return;
    window.apiFetch('/api/admin/dashboard')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.kpis?.[0]?.value && setLedgerStat(d.kpis[0].value + ' records · live'))
      .catch(() => setLedgerStat('Ledger online'));
  }, [portal]);

  const [citizenBadges, setCitizenBadges] = useState(null);
  const [officerBadges, setOfficerBadges] = useState(null);
  
  useEffect(() => {
    if (portal === 'citizen') {
      window.apiFetch('/api/citizen/dashboard')
        .then(r => r.ok ? r.json() : null)
        .then(d => d && setCitizenBadges({
          properties: d.stats?.[0]?.value ?? null,
          taxes: d.unpaidTaxCount || null,
        }))
        .catch(() => {});
    } else if (portal === 'officer') {
      window.apiFetch('/api/officer/badges')
        .then(r => r.ok ? r.json() : null)
        .then(d => d && setOfficerBadges(d))
        .catch(() => {});
    }
  }, [portal]);

  const getBadgeCount = (it) => {
    if (portal === 'citizen' && citizenBadges !== null) {
      if (it.key === 'properties') return citizenBadges.properties;
      if (it.key === 'taxes') return citizenBadges.taxes;
    }
    if (portal === 'officer' && officerBadges !== null) {
      if (it.key === 'mutations') return officerBadges.mutations;
      if (it.key === 'disputes') return officerBadges.disputes;
      if (it.key === 'fraud') return officerBadges.fraud;
      if (it.key === 'registrations') return officerBadges.registrations || null;
    }
    return it.count ?? null;
  };

  const handleLogout = () => {
    localStorage.removeItem('tl_token');
    localStorage.removeItem('tl_user');
    localStorage.removeItem('tl_flags');
    window.location.href = '/logout';
  };
  return (
    <aside className="flex flex-col h-full w-[260px] shrink-0 border-r"
           style={{borderColor:'var(--line)', background:'var(--bg-2)'}}>
      <div className="px-5 pt-5 pb-3 cursor-pointer" onClick={() => navigate(homeRoute)}>
        <Brand/>
      </div>
      <div className="px-1 pb-3">
        <RolePill role={cfg.role} color={cfg.accent}/>
      </div>
      {portal !== 'admin' && (
        <div className="px-3 pb-2">
          <div className="relative">
            <input className="input-field pl-9 text-[13px]" placeholder="Search records, IDs…" style={{background:'var(--surface)'}}
                   onKeyDown={e => { if(e.key==='Enter' && e.target.value.trim()) { navigate('/citizen/properties'); e.target.value=''; } }}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 kbd">⌘K</span>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-auto px-2.5 pt-1 pb-3">
        {cfg.sections.map(section => (
          <div key={section.label} className="mb-1">
            <div className="nav-section">{section.label}</div>
            {section.items.filter(it => {
              const fk = FLAG_GATE[it.key];
              return !fk || flags[fk] !== false;
            }).map(it => {
              const isActive = it.key === activeKey;
              return (
                <div key={it.key} className={`nav-item ${isActive ? 'active':''}`}
                     onClick={() => it.path && navigate(it.path)} style={{cursor:'pointer'}}>
                  <Icon name={it.icon} size={17} stroke={isActive?2:1.7}/>
                  <span className="flex-1">{it.name}</span>
                  {getBadgeCount(it) != null && (
                    <span className="nav-count" style={ it.badge==='bad' ? {background:'var(--red-soft)', color:'var(--red)', borderColor:'transparent'} : {} }>{getBadgeCount(it)}</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Ledger status */}
      <div className="mx-3 mb-3 p-3 rounded-2xl flex items-center gap-3"
           style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center"
             style={{background:'var(--leaf-soft)', color:'var(--leaf)'}}>
          <Icon name="Activity" size={14}/>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-900">
            <span className="dot" style={{background:'var(--leaf)', boxShadow:'0 0 0 3px rgba(34,165,89,0.2)'}}/>
            Ledger online
          </div>
          <div className="text-[10.5px] text-ink-500 font-mono mt-0.5">{ledgerStat}</div>
        </div>
      </div>

      {/* User footer */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-t" style={{borderColor:'var(--line)', background:'var(--surface)'}}>
        <div className="w-9 h-9 rounded-full flex items-center justify-center font-semibold text-[13px]"
             style={{background:'var(--ink)', color:'#fbf9f0'}}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold text-ink-900 truncate">{displayName}</div>
          <div className="text-[11px] text-ink-500 truncate">{displaySub}</div>
        </div>
        <button onClick={handleLogout} className="text-ink-500 hover:text-ink-900 p-1.5 rounded-md"
                style={{border:'1px solid var(--line-2)'}} title="Sign out">
          <Icon name="LogOut" size={13}/>
        </button>
      </div>
    </aside>
  );
}

function TopBar({ portal, crumbs=[], action, search=true }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { toast, Toasts } = useToast();
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    window.apiFetch('/api/notifications')
      .then(r => r.ok ? r.json() : [])
      .then(items => { setNotifCount(items.length); window.__notifications__ = items; })
      .catch(() => {});
  }, []);

  const showNotifications = () => {
    const items = window.__notifications__ || [];
    if (!items.length) { toast('No new notifications', 'info'); return; }
    items.slice(0, 4).forEach((n, i) => setTimeout(() => toast(n.message, n.type || 'info'), i * 350));
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter' && q.trim()) {
      const term = q.trim().toLowerCase();
      // Route based on portal boundaries
      if (portal === 'officer') {
        navigate('/officer/mutations');
      } else if (portal === 'admin') {
        navigate('/admin/properties');
      } else {
        if (term.startsWith('prp-') || term.startsWith('blr/')) navigate('/citizen/properties');
        else if (term.startsWith('mut-')) navigate('/citizen/mutations');
        else navigate('/citizen/properties');
      }
      setQ('');
    }
  };

  return (
    <>
    <div className="flex items-center gap-4 h-[64px] px-7 border-b shrink-0"
         style={{borderColor:'var(--line)', background:'rgba(244,241,230,0.78)', backdropFilter:'blur(8px)'}}>
      <div className="flex items-center gap-2 text-[13px] text-ink-500">
        {crumbs.map((c,i)=>(
          <React.Fragment key={i}>
            <span className={i===crumbs.length-1?'text-ink-900 font-medium':''}>{c}</span>
            {i<crumbs.length-1 && <Icon name="ChevronRight" size={13} className="text-ink-400 opacity-70"/>}
          </React.Fragment>
        ))}
      </div>
      <div className="flex-1"/>
      {search && (
        <div className="relative w-[280px] hidden lg:block">
          <input className="input-field pl-9 text-[13px]" placeholder="Search anything… (Enter)"
                 value={q} onChange={e=>setQ(e.target.value)} onKeyDown={handleSearch}/>
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
        </div>
      )}
      <button onClick={showNotifications}
              className="relative p-2.5 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line-2)'}}>
        <Icon name="Bell" size={15} className="text-ink-900"/>
        {notifCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{background:'var(--red)', boxShadow:'0 0 0 2px var(--bg)'}}/>
        )}
      </button>
      <button onClick={() => toast('For support: support@terraledger.gov.in', 'info')}
              className="p-2.5 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line-2)'}}>
        <Icon name="HelpCircle" size={15} className="text-ink-900"/>
      </button>
      {action}
    </div>
    <Toasts/>
    </>
  );
}

function StatusBadge({ status }) {
  const map = {
    active:    { fg:'#0e1812', bg:'#dbf0e2', dot:'#22a559', label:'Active' },
    suspended: { fg:'#b53224', bg:'#fae0db', dot:'#b53224', label:'Suspended' },
    disputed:  { fg:'#a85a0c', bg:'#fbeed0', dot:'#c97a14', label:'Disputed' },
    pending:   { fg:'#a85a0c', bg:'#fbeed0', dot:'#c97a14', label:'Pending' },
    approved:  { fg:'#0f3b22', bg:'#dbf0e2', dot:'#22a559', label:'Approved' },
    rejected:  { fg:'#b53224', bg:'#fae0db', dot:'#b53224', label:'Rejected' },
    verified:  { fg:'#0f3b22', bg:'#dbf0e2', dot:'#22a559', label:'Verified' },
    review:    { fg:'#1f4d99', bg:'#dde9fb', dot:'#2b6dd0', label:'In Review' },
    scheduled: { fg:'#1f4d99', bg:'#dde9fb', dot:'#2b6dd0', label:'Scheduled' },
    closed:    { fg:'#5a665b', bg:'#efece0', dot:'#8a8f82', label:'Closed' },
    high:      { fg:'#b53224', bg:'#fae0db', dot:'#b53224', label:'High' },
    medium:    { fg:'#a85a0c', bg:'#fbeed0', dot:'#c97a14', label:'Medium' },
    low:       { fg:'#5a665b', bg:'#efece0', dot:'#8a8f82', label:'Low' },
    paid:      { fg:'#0f3b22', bg:'#dbf0e2', dot:'#22a559', label:'Paid' },
    due:       { fg:'#a85a0c', bg:'#fbeed0', dot:'#c97a14', label:'Due' },
  };
  const it = map[status] || { fg:'#5a665b', bg:'#efece0', dot:'#8a8f82', label: status };
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-medium"
          style={{ color: it.fg, background: it.bg, fontSize:'11px' }}>
      <span className="dot" style={{background: it.dot}}/>
      {it.label}
    </span>
  );
}

function Tag({ children, color='#22a559' }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-medium"
          style={{ background:'var(--surface)', border:'1px solid var(--line-2)', color:'var(--ink-2)' }}>
      <span className="dot" style={{background: color}}/>
      {children}
    </span>
  );
}

// Screen frame: cream bg + topographic overlay
function Screen({ children, className='' }) {
  return (
    <div className={`tl-screen relative w-full h-full overflow-hidden tl-bg ${className}`}>
      <div className="tl-contour"/>
      <div className="relative flex w-full h-full">{children}</div>
    </div>
  );
}

function PortalFrame({ portal, activeKey, crumbs, action, children, search=true }) {
  const showSearch = search && portal !== 'admin';
  return (
    <Screen>
      <Sidebar portal={portal} activeKey={activeKey}/>
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar portal={portal} crumbs={crumbs} action={action} search={showSearch}/>
        <div className="flex-1 overflow-auto">{children}</div>
      </div>
    </Screen>
  );
}

function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="flex items-end justify-between px-8 pt-8 pb-7 gap-6">
      <div>
        {eyebrow && (
          <div className="mb-3"><Tag>{eyebrow}</Tag></div>
        )}
        <h1 className="display text-[44px] tracking-tight text-ink-900 leading-[1.05]">{title}</h1>
        {subtitle && <div className="text-[14px] text-ink-500 mt-2 max-w-[640px]">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

// Tiny charts
function BarChart({ data, accent='#22a559' }) {
  const BAR_H = 160;
  const max = Math.max(...data.map(d => d.value), 0.001);
  return (
    <div className="flex items-end gap-3 px-1">
      {data.map((d, i) => {
        const h = Math.max(4, Math.round((d.value / max) * BAR_H));
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <div className="text-[10.5px] font-mono text-ink-900 font-semibold">{d.label2 || ''}</div>
            <div className="w-full flex items-end" style={{height: BAR_H}}>
              <div className="w-full rounded-t-lg" style={{
                height: h,
                background: accent,
              }}/>
            </div>
            <div className="text-[10.5px] text-ink-500">{d.label}</div>
          </div>
        );
      })}
    </div>
  );
}

function Donut({ segments, size=180, thickness=22, totalLabel='Total' }) {
  const total = segments.reduce((s,x)=>s+x.value, 0);
  const r = size/2 - thickness/2;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--line)" strokeWidth={thickness}/>
        {segments.map((s,i)=>{
          const len = (s.value/total) * C;
          const dasharray = `${len} ${C-len}`;
          const el = (
            <circle key={i} cx={size/2} cy={size/2} r={r}
                    fill="none" stroke={s.color} strokeWidth={thickness}
                    strokeDasharray={dasharray} strokeDashoffset={-offset}
                    strokeLinecap="butt"/>
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="display text-[30px] text-ink-900 leading-none">{total.toLocaleString()}</div>
        <div className="text-[10.5px] text-ink-500 mt-1 uppercase tracking-wider">{totalLabel}</div>
      </div>
    </div>
  );
}

function Sparkline({ data, color='#22a559', width=120, height=36 }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v,i)=>{
    const x = (i/(data.length-1)) * width;
    const y = height - ((v-min)/(max-min || 1)) * height;
    return `${x},${y}`;
  }).join(' ');
  const id = `spark-${color.replace(/[^a-z0-9]/gi,'')}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}

// Aerial photo placeholder — procedural CSS landscape.
// `variant` controls the palette; `parcel` overlays a stylized plot polygon.
function Aerial({ variant=1, parcel=true, className='', style }) {
  return (
    <div className={`aerial aerial-${variant} ${className}`} style={style}>
      {/* River / road */}
      <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 400 240">
        <path d="M -20 180 C 60 170, 140 200, 240 160 S 380 100, 440 110"
              stroke="rgba(180,200,210,0.4)" strokeWidth="6" fill="none" opacity="0.7"/>
        {/* field divisions */}
        <g stroke="rgba(0,0,0,0.15)" strokeWidth="1" fill="none">
          <path d="M 100 0 L 80 240"/>
          <path d="M 220 0 L 200 240"/>
          <path d="M 0 80 L 400 60"/>
          <path d="M 0 140 L 400 130"/>
        </g>
        {parcel && (
          <g>
            <path d="M 140 80 L 270 70 L 280 150 L 150 160 Z"
                  fill="rgba(34,165,89,0.18)" stroke="#dbf0e2" strokeWidth="2"
                  strokeDasharray="3 3" />
            <circle cx="210" cy="115" r="4" fill="#fff"/>
            <circle cx="210" cy="115" r="10" fill="none" stroke="#fff" strokeOpacity="0.7"/>
          </g>
        )}
      </svg>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function ToastItem({ id, msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, []);
  const cfg = {
    success: { color:'#22a559', bg:'#f0faf4', border:'#c3ebd3', icon:'CheckCircle2', label:'Success' },
    error:   { color:'#b53224', bg:'#fdf2f0', border:'#f5c6c0', icon:'XCircle',      label:'Error'   },
    info:    { color:'#2b6dd0', bg:'#f0f5fd', border:'#c0d5f7', icon:'Info',          label:'Info'    },
    warning: { color:'#c97a14', bg:'#fdf6ec', border:'#f5ddb0', icon:'AlertTriangle', label:'Warning' },
  };
  const { color, bg, border, icon, label } = cfg[type] || cfg.info;
  return (
    <div style={{
      display:'flex', alignItems:'flex-start', gap:12,
      padding:'14px 16px', borderRadius:14, minWidth:280, maxWidth:380,
      background: bg, border:`1px solid ${border}`,
      boxShadow:'0 4px 24px rgba(14,24,18,0.10), 0 1px 4px rgba(14,24,18,0.06)',
      animation:'slideDown .22s cubic-bezier(.16,1,.3,1)',
    }}>
      <div style={{ width:32, height:32, borderRadius:8, flexShrink:0, display:'flex',
                    alignItems:'center', justifyContent:'center',
                    background:`${color}18`, color }}>
        <Icon name={icon} size={16}/>
      </div>
      <div style={{ flex:1, minWidth:0, paddingTop:2 }}>
        <div style={{ fontSize:12, fontWeight:700, color, marginBottom:2, textTransform:'uppercase',
                      letterSpacing:'0.06em' }}>{label}</div>
        <div style={{ fontSize:13, fontWeight:500, color:'#1a2b1e', lineHeight:1.45 }}>{msg}</div>
      </div>
      <button onClick={onClose} style={{
        background:`${color}14`, border:`1px solid ${color}30`,
        color, cursor:'pointer', flexShrink:0,
        borderRadius:8, width:26, height:26,
        display:'flex', alignItems:'center', justifyContent:'center',
        marginTop:1, transition:'background .15s, transform .15s',
      }}
        onMouseEnter={e => { e.currentTarget.style.background=`${color}28`; e.currentTarget.style.transform='scale(1.1)'; }}
        onMouseLeave={e => { e.currentTarget.style.background=`${color}14`; e.currentTarget.style.transform='scale(1)'; }}
      >
        <Icon name="X" size={12}/>
      </button>
    </div>
  );
}

function ToastContainer({ toasts, remove }) {
  return (
    <div style={{ position:'fixed', top:24, right:24, zIndex:9999, display:'flex', flexDirection:'column', gap:8, pointerEvents:'none' }}>
      {toasts.map(t => (
        <div key={t.id} style={{ pointerEvents:'auto' }}>
          <ToastItem id={t.id} msg={t.msg} type={t.type} onClose={() => remove(t.id)}/>
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const remove = useCallback((id) => setToasts(p => p.filter(t => t.id !== id)), []);
  const toast  = useCallback((msg, type = 'success') => setToasts(p => [...p, { id: Date.now() + Math.random(), msg, type }]), []);
  const Toasts = useCallback(() => <ToastContainer toasts={toasts} remove={remove}/>, [toasts, remove]);
  return { toast, Toasts };
}

// CSV download helper — Excel-compatible with BOM + human-readable headers
function downloadCSV(filename, rows) {
  if (!rows || !rows.length) return;
  const keys = Object.keys(rows[0]);
  // Convert snake_case / camelCase keys → Title Case headers
  const toHeader = k => k.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2')
    .split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const headers = keys.map(toHeader);
  const escape  = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines   = [
    'sep=,',                              // forces Excel to use comma regardless of locale
    headers.map(escape).join(','),
    ...rows.map(r => keys.map(k => escape(r[k])).join(',')),
  ];
  // UTF-8 BOM (\uFEFF) makes Excel auto-detect encoding correctly
  const csv = '\uFEFF' + lines.join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = filename.endsWith('.csv') ? filename : filename + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

Object.assign(window, { Sidebar, TopBar, StatusBadge, Tag, Screen, PortalFrame, PageHeader, BarChart, Donut, Sparkline, Aerial, NAV, useToast, downloadCSV });
