import React from 'react';

function DocViewerPanel({ doc, onClose }) {
  const [blobUrl, setBlobUrl] = React.useState(null);
  const [err, setErr]         = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!doc?.id) { setLoading(false); setErr(true); return; }
    const token = localStorage.getItem('tl_token');
    fetch(`/api/documents/${doc.id}/download`, {
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': '*/*' },
    })
      .then(r => { if (!r.ok) throw new Error(); return r.blob(); })
      .then(blob => { setBlobUrl(URL.createObjectURL(blob)); setLoading(false); })
      .catch(() => { setErr(true); setLoading(false); });
    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [doc?.id]);

  return (
    <div style={{ position:'fixed', inset:0, zIndex:600, display:'flex', alignItems:'stretch', justifyContent:'flex-end' }}
         onClick={onClose}>
      <div style={{ width:'min(780px,90vw)', height:'100%', background:'var(--bg-2)', borderLeft:'1px solid var(--line)',
                    display:'flex', flexDirection:'column', boxShadow:'-16px 0 48px rgba(14,24,18,0.18)' }}
           onClick={e => e.stopPropagation()}>
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--line)', display:'flex', alignItems:'center', gap:12, background:'var(--ink)' }}>
          <Icon name="FileText" size={16} style={{ color:'#fbf9f0' }}/>
          <div style={{ flex:1, color:'#fbf9f0', fontWeight:600, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {doc.name}
          </div>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,0.1)', border:'none', borderRadius:8, width:30, height:30,
                                             display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'rgba(255,255,255,0.7)' }}>
            <Icon name="X" size={14}/>
          </button>
        </div>
        <div style={{ flex:1, position:'relative', background:'#f0ece0' }}>
          {loading && (
            <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:10, color:'var(--mute)' }}>
              <Icon name="Loader" size={28} style={{ animation:'spin 1s linear infinite' }}/>
              <div style={{ fontSize:13 }}>Loading document…</div>
            </div>
          )}
          {err && !loading && (
            <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:10, color:'var(--mute)' }}>
              <Icon name="FileX" size={36}/>
              <div style={{ fontSize:13 }}>No file attached to this document</div>
            </div>
          )}
          {blobUrl && !loading && (
            <iframe src={blobUrl} title={doc.name}
                    style={{ width:'100%', height:'100%', border:'none' }}/>
          )}
        </div>
      </div>
    </div>
  );
}

function OfficerPropertyRegistrations() {
  const { toast, Toasts } = window.useToast();
  const [rows, setRows]           = React.useState([]);
  const [loading, setLoading]     = React.useState(true);
  const [selected, setSelected]   = React.useState(null);
  const [search, setSearch]       = React.useState('');
  const [actioning, setActioning] = React.useState(false);
  const [viewingDoc, setViewingDoc] = React.useState(null);

  const load = () => {
    setLoading(true);
    window.apiFetch('/api/officer/property-registrations')
      .then(r => r.json())
      .then(d => {
        const list = Array.isArray(d) ? d : [];
        setRows(list);
        if (list.length) setSelected(list[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  React.useEffect(() => { load(); }, []);


  const doAction = async (action) => {
    if (!selected) return;
    setActioning(true);
    try {
      const r = await window.apiFetch(`/api/officer/property-registrations/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      const d = await r.json();
      if (d.success) {
        toast(
          action === 'schedule_field_visit'
            ? `${selected.uid} sent to Field Visit queue`
            : `${selected.uid} rejected`,
          action === 'schedule_field_visit' ? 'success' : 'error'
        );
        setTimeout(() => {
          setRows(prev => {
            const next = prev.filter(row => row.id !== selected.id);
            setSelected(next[0] || null);
            return next;
          });
        }, 1000);
      } else {
        toast(d.message || 'Action failed — please retry', 'error');
      }
    } catch {
      toast('Network error — please retry', 'error');
    }
    setActioning(false);
  };

  const filtered = rows.filter(r => {
    const q = search.toLowerCase();
    return !q
      || r.uid?.toLowerCase().includes(q)
      || r.owner?.toLowerCase().includes(q)
      || r.address?.toLowerCase().includes(q)
      || r.city?.toLowerCase().includes(q);
  });

  const slaRows = rows.filter(r => (r.days || 0) > 7);

  return (
    <PortalFrame portal="officer" activeKey="registrations" crumbs={['Verification', 'Property Registrations']}>
      <Toasts/>
      {viewingDoc && <DocViewerPanel doc={viewingDoc} onClose={() => setViewingDoc(null)}/>}
      <div className="flex h-full overflow-hidden">

        {/* ── Left list pane ── */}
        <div className="flex flex-col border-r shrink-0" style={{ width: 340, borderColor: 'var(--line)', background: 'var(--bg-2)' }}>
          <div className="px-4 pt-5 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="display text-[20px] text-ink-900 leading-none">New Registrations</div>
                <div className="text-[11.5px] text-ink-500 mt-1">{rows.length} pending verification</div>
              </div>
              <button onClick={() => { window.downloadCSV?.('registrations.csv', filtered.map(r => ({ uid: r.uid, owner: r.owner, city: r.city, days: r.days }))); toast(`Exported ${filtered.length} records`); }}
                      className="btn text-[12px]"><Icon name="Download" size={13}/></button>
            </div>
            <div className="relative">
              <input className="input-field pl-8 text-[12.5px] w-full" placeholder="Search UID, owner, city…"
                     value={search} onChange={e => setSearch(e.target.value)}/>
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
              {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="X" size={11}/></button>}
            </div>
          </div>

          {/* KPI pills */}
          <div className="flex gap-2 px-4 py-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: '#dde9fb' }}>
              <div className="display text-[22px] text-[#1f4d99] leading-none">{rows.length}</div>
              <div className="text-[10px] text-[#1f4d99] mt-0.5">Pending</div>
            </div>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: slaRows.length > 0 ? '#fae0db' : 'var(--surface)' }}>
              <div className="display text-[22px] leading-none" style={{ color: slaRows.length > 0 ? '#b53224' : 'var(--ink-2)' }}>
                {slaRows.length}
              </div>
              <div className="text-[10px] mt-0.5" style={{ color: slaRows.length > 0 ? '#b53224' : 'var(--ink-3)' }}>Overdue (&gt;7d)</div>
            </div>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: 'var(--surface)' }}>
              <div className="display text-[22px] text-ink-700 leading-none">
                {rows.length ? (rows.reduce((s, r) => s + (r.days || 0), 0) / rows.length).toFixed(1) : '—'}
              </div>
              <div className="text-[10px] text-ink-400 mt-0.5">Avg days</div>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-auto">
            {loading && <div className="p-6 text-[13px] text-ink-500 text-center">Loading…</div>}
            {!loading && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
                <Icon name="CheckCircle2" size={36} className="text-leaf-600"/>
                <div className="text-[13px] text-ink-500">
                  {search ? `No results for "${search}"` : 'No pending registrations — all clear!'}
                </div>
              </div>
            )}
            {filtered.map(r => {
              const isSelected = selected?.id === r.id;
              return (
                <button key={r.id} onClick={() => setSelected(r)}
                        className="w-full text-left px-4 py-3.5 border-b flex flex-col gap-1.5"
                        style={{ borderColor: 'var(--line)', background: isSelected ? 'var(--surface)' : 'transparent',
                                 borderLeft: isSelected ? '3px solid #2b6dd0' : '3px solid transparent' }}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12.5px] text-ink-900 font-semibold">{r.uid}</span>
                    <span className={`text-[11px] font-mono font-semibold ${r.days > 7 ? 'text-rose-600' : r.days > 3 ? 'text-amber-600' : 'text-ink-500'}`}>
                      {r.days}d{r.days > 7 ? ' ⚠' : ''}
                    </span>
                  </div>
                  <div className="text-[12px] text-ink-700 font-medium">{r.owner}</div>
                  <div className="text-[11px] text-ink-400 truncate">{r.address}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10.5px] font-mono text-ink-500">{r.city}</span>
                    <span className="text-ink-300">·</span>
                    <span className="text-[10.5px] text-ink-500">{r.area_sqft?.toLocaleString()} sqft</span>
                    {r.documents?.length > 0 && (
                      <>
                        <span className="text-ink-300">·</span>
                        <span className="text-[10.5px] text-[#2b6dd0]"><Icon name="Paperclip" size={10}/> {r.documents.length} doc{r.documents.length !== 1 ? 's' : ''}</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right detail pane ── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center flex-col gap-3 text-ink-400">
              <Icon name="ClipboardList" size={36}/>
              <div className="text-[14px]">Select a registration to review</div>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-7 pt-6 pb-5 border-b shrink-0" style={{ borderColor: 'var(--line)' }}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono text-[13px] text-ink-500">{selected.uid}</span>
                      {selected.days > 7 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>
                          Overdue
                        </span>
                      )}
                    </div>
                    <div className="display text-[26px] text-ink-900 leading-tight truncate max-w-[480px]">{selected.address}</div>
                    <div className="text-[12.5px] text-ink-500 mt-1 font-mono">{selected.city} · {selected.area_sqft?.toLocaleString()} sqft · {selected.days}d pending</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => doAction('reject')} disabled={actioning} className="btn btn-danger">
                      <Icon name="X" size={14}/> {actioning ? '…' : 'Reject'}
                    </button>
                    <button onClick={() => doAction('schedule_field_visit')} disabled={actioning} className="btn btn-primary">
                      <Icon name="MapPin" size={14}/> {actioning ? '…' : 'Schedule Field Visit'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-2 gap-0 divide-x" style={{ borderColor: 'var(--line)', minHeight: '100%' }}>

                  {/* Left column */}
                  <div className="p-6 space-y-6">

                    {/* Owner info */}
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">Applicant</div>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { l: 'Owner name',     v: selected.owner },
                          { l: 'Email',          v: selected.owner_email, mono: true },
                          { l: 'Survey number',  v: selected.survey_number, mono: true },
                          { l: 'Days pending',   v: `${selected.days}d`, mono: true, warn: selected.days > 7 },
                        ].map((f, i) => (
                          <div key={i}>
                            <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div>
                            <div className={`text-[13px] mt-1 font-medium ${f.mono ? 'font-mono' : ''} ${f.warn ? 'text-rose-600' : 'text-ink-900'}`}>{f.v || '—'}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Property details */}
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">Property details</div>
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { l: 'City',          v: selected.city },
                          { l: 'Area',          v: `${selected.area_sqft?.toLocaleString()} sqft`, mono: true },
                          { l: 'Declared value', v: selected.declared_value ? `₹${Number(selected.declared_value).toLocaleString('en-IN')}` : '—', mono: true },
                        ].map((f, i) => (
                          <div key={i}>
                            <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div>
                            <div className={`text-[13px] mt-1 font-medium ${f.mono ? 'font-mono' : ''} text-ink-900`}>{f.v || '—'}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Documents */}
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">
                        Submitted documents
                      </div>
                      {(!selected.documents || selected.documents.length === 0) ? (
                        <div className="flex flex-col items-center py-8 gap-2 rounded-xl" style={{ background: 'var(--surface)' }}>
                          <Icon name="FileX" size={28} className="text-ink-400"/>
                          <div className="text-[12.5px] text-ink-400">No documents uploaded yet</div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {selected.documents.map((doc, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                                 style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
                              <div className="w-9 h-10 rounded-md flex items-center justify-center shrink-0"
                                   style={{ background: 'var(--ink)', color: '#fbf9f0' }}>
                                <Icon name="FileText" size={13}/>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="text-[12.5px] text-ink-900 font-medium truncate">{doc.name}</div>
                                <div className="text-[10.5px] text-ink-500 font-mono mt-0.5">{doc.type}{doc.size ? ` · ${doc.size}` : ''}</div>
                              </div>
                              <button onClick={() => setViewingDoc(doc)}
                                      className="text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0"
                                      style={{ background: '#dde9fb', color: '#1f4d99' }}>
                                <Icon name="Eye" size={11}/> View
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right column: checklist + next step info */}
                  <div className="p-6 space-y-6">

                    {/* Checklist */}
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">Initial verification checklist</div>
                      <div className="space-y-2">
                        {[
                          'Survey number matches municipal records',
                          'Applicant identity verified against submitted ID',
                          'Property address is within jurisdiction',
                          'No existing registration under same survey number',
                          'Declared value within acceptable market range',
                        ].map((item, i) => (
                          <CheckItem key={i} label={item}/>
                        ))}
                      </div>
                    </div>

                    {/* What happens next */}
                    <div className="p-4 rounded-xl space-y-3" style={{ background: '#dde9fb', border: '1px solid #bed2f5' }}>
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-[#1f4d99]">
                        <Icon name="MapPin" size={13}/> What happens on "Schedule Field Visit"
                      </div>
                      <ul className="text-[12px] text-ink-700 space-y-1.5">
                        <li>• Property moves to <span className="font-mono font-semibold">Field Visit</span> queue</li>
                        <li>• You can physically inspect the site</li>
                        <li>• Set the official assessed value during the visit</li>
                        <li>• Final approval & tax bill generated after field visit</li>
                      </ul>
                    </div>

                    {/* Decision guide */}
                    <div className="p-4 rounded-xl space-y-2" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
                      <div className="text-[11px] font-semibold text-ink-700 uppercase tracking-wider">Decision guide</div>
                      <div className="text-[11.5px] text-ink-500 leading-relaxed">
                        <span className="font-semibold text-[#2b6dd0]">Schedule Field Visit</span> — passes the application to the Field Visits queue for physical inspection and final approval.<br/><br/>
                        <span className="font-semibold text-rose-600">Reject</span> — marks registration as <span className="font-mono">rejected</span>; applicant must re-submit with correct details.
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PortalFrame>
  );
}

function CheckItem({ label }) {
  const [checked, setChecked] = React.useState(false);
  return (
    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl hover:bg-[var(--surface-warm)]">
      <div className="mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0"
           style={{ background: checked ? '#22a559' : 'var(--surface)', border: `1.5px solid ${checked ? '#22a559' : 'var(--line-2)'}` }}
           onClick={() => setChecked(v => !v)}>
        {checked && <Icon name="Check" size={10} style={{ color: '#fff' }}/>}
      </div>
      <span className="text-[12.5px] text-ink-700 leading-snug">{label}</span>
    </label>
  );
}

window.OfficerPropertyRegistrations = OfficerPropertyRegistrations;
