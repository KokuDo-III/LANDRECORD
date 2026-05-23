import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function InviteCodes({ toast }) {
  const [invites, setInvites]   = React.useState([]);
  const [role, setRole]         = React.useState('officer');
  const [generating, setGen]    = React.useState(false);
  const [newCode, setNewCode]   = React.useState(null);

  const load = () => {
    window.apiFetch('/api/admin/invites').then(r => r.json()).then(d => setInvites(d.invites || []));
  };

  React.useEffect(() => { load(); }, []);

  const generate = async () => {
    setGen(true);
    setNewCode(null);
    try {
      const r = await window.apiFetch('/api/admin/invites', { method: 'POST', body: JSON.stringify({ role }) });
      const d = await r.json();
      setNewCode(d.code);
      toast(`Invite code generated for ${d.role}`);
      load();
    } catch { toast('Failed to generate code', 'error'); }
    finally { setGen(false); }
  };

  const revoke = async (id) => {
    await window.apiFetch(`/api/admin/invites/${id}`, { method: 'DELETE' });
    toast('Invite revoked');
    load();
  };

  const copy = (code) => {
    navigator.clipboard?.writeText(code);
    toast('Code copied to clipboard');
  };

  return (
    <div className="panel overflow-hidden">
      <div className="px-6 pt-5 pb-4 border-b" style={{borderColor:'var(--line)'}}>
        <h3 className="display text-[20px] text-ink-900 leading-none">Invite codes</h3>
        <div className="text-[12.5px] text-ink-500 mt-1">Generate single-use hashed codes to onboard officers and admins.</div>
      </div>

      <div className="p-6 space-y-4">
        {/* Generator */}
        <div className="flex items-center gap-3">
          <select value={role} onChange={e => setRole(e.target.value)} className="input-field text-[13px]" style={{width:160}}>
            <option value="officer">Officer</option>
            <option value="admin">Admin</option>
          </select>
          <button onClick={generate} disabled={generating} className="btn btn-primary">
            <Icon name="KeyRound" size={14}/> {generating ? 'Generating…' : 'Generate code'}
          </button>
        </div>

        {/* Newly generated code — shown once */}
        {newCode && (
          <div className="flex items-center gap-3 p-4 rounded-xl" style={{background:'var(--leaf-soft)', border:'1.5px solid #22a559'}}>
            <Icon name="KeyRound" size={16} style={{color:'#22a559', flexShrink:0}}/>
            <div className="flex-1">
              <div className="text-[11px] text-ink-500 uppercase tracking-wider mb-1">Share this code once — it won't be shown again</div>
              <div className="font-mono text-[15px] font-bold text-ink-900">{newCode}</div>
            </div>
            <button onClick={() => copy(newCode)} className="btn">
              <Icon name="Copy" size={13}/> Copy
            </button>
          </div>
        )}

        {/* Existing codes */}
        {invites.length > 0 && (
          <table className="tl-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Status</th>
                <th>Used by</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {invites.map(inv => (
                <tr key={inv.id}>
                  <td><span className="font-mono text-[12px]">{inv.role}</span></td>
                  <td>
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium px-2 py-0.5 rounded-full"
                          style={inv.used ? {background:'var(--line)', color:'var(--mute)'} : {background:'var(--leaf-soft)', color:'#22a559'}}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{background: inv.used ? 'var(--mute)' : '#22a559'}}/>
                      {inv.used ? 'Used' : 'Active'}
                    </span>
                  </td>
                  <td>
                    {inv.used_by_name
                      ? <div>
                          <div className="text-[13px] font-medium text-ink-900">{inv.used_by_name}</div>
                          <div className="text-[11.5px] text-ink-500">{inv.used_by_email}</div>
                        </div>
                      : <span className="text-[12.5px] text-ink-400">—</span>
                    }
                  </td>
                  <td className="text-[12.5px] text-ink-500">{inv.created_at}</td>
                  <td className="text-right">
                    {!inv.used && (
                      <button onClick={() => revoke(inv.id)} className="text-[12px] text-rose-600 hover:underline">Revoke</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {invites.length === 0 && !newCode && (
          <div className="text-[13px] text-ink-400 py-2">No invite codes generated yet.</div>
        )}
      </div>
    </div>
  );
}

function AdminSettings() {
  const { toast, Toasts } = window.useToast();
  const [flags, setFlags]   = React.useState(null);
  const [dirty, setDirty]   = React.useState({});
  const [saving, setSaving] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem('tl_token');
    fetch('/api/admin/settings', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then(r => r.json())
      .then(d => { setFlags(d.flags); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const features = [
    {
      key:    'auction_module',
      label:  'Auction module',
      sub:    'Allow scheduling property auctions for delinquent accounts.',
      icon:   'Gavel',
      effect: 'Disabling hides the Auctions section from all admin users.',
    },
    {
      key:    'mutation_notifications',
      label:  'Mutation notifications',
      sub:    'Send SMS/email alerts on mutation status changes.',
      icon:   'Bell',
      effect: 'Disabling suppresses all outbound mutation alerts.',
    },
    {
      key:    'fraud_detection',
      label:  'Fraud detection engine',
      sub:    'Auto-flag anomalous transactions for review.',
      icon:   'ShieldAlert',
      effect: 'Disabling hides the Fraud Monitor from officer portals.',
    },
    {
      key:    'public_search',
      label:  'Public property search',
      sub:    'Allow unauthenticated users to search registered parcels.',
      icon:   'Globe',
      effect: 'Enabling exposes /api/properties to unauthenticated requests.',
    },
    {
      key:    'maintenance_mode',
      label:  'Maintenance mode',
      sub:    'Redirect all non-admin traffic to a maintenance notice.',
      icon:   'TriangleAlert',
      effect: 'Citizens and officers will see a maintenance screen immediately.',
      danger: true,
    },
  ];

  const effective = { ...flags, ...dirty };

  const toggle = (key) => {
    setDirty(d => ({ ...d, [key]: !(effective[key]) }));
  };

  const save = async () => {
    setSaving(true);
    const token = localStorage.getItem('tl_token');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(effective),
      });
      const d = await res.json();
      setFlags(d.flags);
      setDirty({});
      // Bust the frontend flag cache so every other tab/window picks up the change on next load
      try { localStorage.setItem('tl_flags', JSON.stringify(d.flags)); } catch {}
      window.dispatchEvent(new CustomEvent('tl:flags-updated', { detail: d.flags }));
      toast('Settings saved and enforced platform-wide');
    } catch {
      toast('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const hasDirty = Object.keys(dirty).length > 0;

  const [sysInfo, setSysInfo] = React.useState(null);
  React.useEffect(() => {
    window.apiFetch('/api/admin/system-info')
      .then(r => r.json())
      .then(d => setSysInfo(d))
      .catch(() => {});
  }, []);

  if (loading) return (
    <PortalFrame portal="admin" activeKey="settings" crumbs={['System', 'Settings']}>
      <div className="px-8 py-10 space-y-4 animate-pulse">
        {[0,1,2,3,4].map(i => <div key={i} className="card h-20" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  return (
    <PortalFrame portal="admin" activeKey="settings" crumbs={['System', 'Settings']}>
      <Toasts />
      <PageHeader
        eyebrow="Configuration"
        title={<>System <span className="display-italic">settings</span></>}
        subtitle="Configure platform-wide behaviour, feature flags, and notifications."
        action={
          <div className="flex items-center gap-2.5">
            {hasDirty && (
              <span className="text-[12px] text-amber-700 font-medium px-3 py-1.5 rounded-full"
                    style={{background:'var(--amber-soft)'}}>
                <Icon name="Circle" size={8} style={{display:'inline',marginRight:4,color:'#c97a14'}}/> Unsaved changes
              </span>
            )}
            <button onClick={save} disabled={saving || !hasDirty} className="btn btn-primary"
                    style={{opacity: (!hasDirty || saving) ? 0.6 : 1}}>
              {saving ? 'Saving…' : <><Icon name="Save" size={14}/> Save &amp; enforce</>}
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-6">

        {/* Feature flags */}
        <div className="panel overflow-hidden">
          <div className="px-6 pt-5 pb-4 border-b" style={{borderColor:'var(--line)'}}>
            <h3 className="display text-[20px] text-ink-900 leading-none">Feature flags</h3>
            <div className="text-[12.5px] text-ink-500 mt-1">
              Changes are <strong>server-side enforced</strong> — they persist across sessions and affect all users instantly on save.
            </div>
          </div>

          <div className="divide-y" style={{borderColor:'var(--line)'}}>
            {features.map(f => {
              const on = effective?.[f.key] ?? false;
              const changed = f.key in dirty;
              return (
                <div key={f.key} className={`px-6 py-5 transition-colors ${changed ? 'bg-amber-50/40' : ''}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                           style={{background: on ? (f.danger?'#b5322418':'#22a55918') : 'var(--bg-2)',
                                   color:      on ? (f.danger?'#b53224':'#22a559')    : '#8a8f82'}}>
                        <Icon name={f.icon} size={16}/>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[14px] font-semibold ${f.danger ? '' : 'text-ink-900'}`}
                                style={f.danger ? {color:'#b53224'} : {}}>
                            {f.label}
                          </span>
                          {changed && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide"
                                  style={{background:'var(--amber-soft)', color:'#a85a0c'}}>
                              pending save
                            </span>
                          )}
                        </div>
                        <div className="text-[12.5px] text-ink-500 mt-0.5">{f.sub}</div>
                        <div className="flex items-center gap-1.5 mt-1.5 text-[11.5px]"
                             style={{color: on ? (f.danger?'#b53224':'#22a559') : '#8a8f82'}}>
                          <Icon name={on ? 'CheckCircle2' : 'MinusCircle'} size={11}/>
                          <span>{on ? 'Active — ' : 'Inactive — '}{f.effect}</span>
                        </div>
                      </div>
                    </div>

                    <button onClick={() => toggle(f.key)}
                            className="relative w-12 h-6 rounded-full transition-all duration-200 shrink-0 mt-1"
                            style={{background: on ? (f.danger ? '#b53224' : '#22a559') : 'var(--line-2)'}}>
                      <span className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200"
                            style={{transform: on ? 'translateX(24px)' : 'none'}}/>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Maintenance mode warning */}
        {effective?.maintenance_mode && (
          <div className="flex items-start gap-3 px-5 py-4 rounded-2xl"
               style={{background:'var(--red-soft)', border:'1.5px solid rgba(181,50,36,0.3)'}}>
            <Icon name="TriangleAlert" size={18} style={{color:'var(--red)', marginTop:1, shrink:0}}/>
            <div>
              <div className="text-[13.5px] font-bold" style={{color:'var(--red)'}}>Maintenance mode is active</div>
              <div className="text-[12.5px] mt-0.5" style={{color:'#b53224cc'}}>
                All citizen and officer traffic is being redirected to the maintenance screen.
                {hasDirty && ' Save changes to apply immediately.'}
              </div>
            </div>
          </div>
        )}

        {/* Invite Codes */}
        <InviteCodes toast={toast}/>

        {/* System info */}
        <div className="panel p-6">
          <h3 className="display text-[20px] text-ink-900 mb-1">System information</h3>
          <div className="text-[12px] text-ink-500 mb-5">Platform version and environment details.</div>
          <div className="grid grid-cols-2 gap-x-8">
            {[
              { l:'Platform',    v: sysInfo?.platform },
              { l:'Environment', v: sysInfo?.environment },
              { l:'Database',    v: sysInfo?.database },
              { l:'PHP',         v: sysInfo?.php },
              { l:'Laravel',     v: sysInfo?.laravel },
              { l:'Last backup', v: sysInfo?.last_backup },
            ].map(s => (
              <div key={s.l} className="flex justify-between items-center py-2.5 border-b text-[13px]" style={{borderColor:'var(--line)'}}>
                <span className="text-ink-500">{s.l}</span>
                <span className="font-mono font-medium text-ink-900">{s.v ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </PortalFrame>
  );
}

window.AdminSettings = AdminSettings;
