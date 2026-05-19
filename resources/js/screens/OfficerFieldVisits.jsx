import React from 'react';

const CHECKLIST = [
  'Physical boundaries match revenue records',
  'No encroachments on the plot',
  'Existing structures noted and photographed',
  'GPS coordinates captured',
  'Adjacent owners / neighbours interviewed',
];

const VISIT_STATUS = {
  pending:   { label: 'Unscheduled', fg: '#a85a0c', bg: '#fbeed0', dot: '#c97a14' },
  scheduled: { label: 'Scheduled',   fg: '#1f4d99', bg: '#dde9fb', dot: '#2b6dd0' },
  completed: { label: 'Completed',   fg: '#0f3b22', bg: '#dbf0e2', dot: '#22a559' },
};

function VisitBadge({ status }) {
  const it = VISIT_STATUS[status] || VISIT_STATUS.pending;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{ color: it.fg, background: it.bg }}>
      <span className="dot" style={{ background: it.dot }}/>{it.label}
    </span>
  );
}

function OfficerFieldVisits() {
  const { toast, Toasts } = window.useToast();
  const [mode, setMode]           = React.useState('mutations');

  // — Mutations (field stage) state —
  const [rows, setRows]           = React.useState([]);
  const [loading, setLoading]     = React.useState(true);
  const [search, setSearch]       = React.useState('');
  const [selected, setSelected]   = React.useState(null);
  const [actioning, setActioning] = React.useState(false);
  const [visitStatus, setVisitStatus] = React.useState({});
  const [checks, setChecks]       = React.useState({});
  const [note, setNote]           = React.useState('');
  const [editNote, setEditNote]   = React.useState(false);
  const [schedDate, setSchedDate] = React.useState({});

  // — Property registrations state —
  const [regs, setRegs]           = React.useState([]);
  const [regsLoading, setRegsLoading] = React.useState(false);
  const [selectedReg, setSelectedReg] = React.useState(null);
  const [assessedValue, setAssessedValue] = React.useState('');
  const [regActioning, setRegActioning]   = React.useState(false);
  const [regSearch, setRegSearch] = React.useState('');

  React.useEffect(() => {
    window.apiFetch('/api/officer/mutations')
      .then(r => r.json())
      .then(d => {
        const fieldRows = (Array.isArray(d) ? d : []).filter(r => r.stage === 'field');
        setRows(fieldRows);
        if (fieldRows.length) setSelected(fieldRows[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const loadRegs = () => {
    setRegsLoading(true);
    window.apiFetch('/api/officer/property-registrations?status=field_visit')
      .then(r => r.json())
      .then(d => { setRegs(Array.isArray(d) ? d : []); setRegsLoading(false); })
      .catch(() => setRegsLoading(false));
  };

  React.useEffect(() => { if (mode === 'registrations') loadRegs(); }, [mode]);

  const doRegAction = async (action) => {
    if (!selectedReg) return;
    if (action === 'approve' && !assessedValue) { toast('Enter the assessed value first', 'error'); return; }
    setRegActioning(true);
    try {
      const r = await window.apiFetch(`/api/officer/property-registrations/${selectedReg.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, assessed_value: assessedValue }),
      });
      const d = await r.json();
      if (d.success) {
        const next = regs.filter(reg => reg.id !== selectedReg.id);
        setRegs(next);
        setSelectedReg(next[0] || null);
        setAssessedValue('');
        toast(
          action === 'approve'
            ? `${selectedReg.uid} approved — now active. Tax record generated.`
            : `${selectedReg.uid} rejected`,
          action === 'approve' ? 'success' : 'error'
        );
      } else { toast('Action failed', 'error'); }
    } catch { toast('Action failed', 'error'); }
    setRegActioning(false);
  };

  const getStatus = (mutId) => visitStatus[mutId] || 'pending';

  const scheduleVisit = (mutId) => {
    setVisitStatus(prev => ({ ...prev, [mutId]: 'scheduled' }));
    setSchedDate(prev => ({ ...prev, [mutId]: '2026-05-20' }));
    toast('Field visit scheduled for 20 May 2026');
  };

  const markComplete = (mutId) => {
    setVisitStatus(prev => ({ ...prev, [mutId]: 'completed' }));
    toast('Field visit marked as completed');
  };

  const toggleCheck = (i) => {
    if (!selected) return;
    setChecks(prev => {
      const cur = prev[selected.mutId] || {};
      return { ...prev, [selected.mutId]: { ...cur, [i]: !cur[i] } };
    });
  };

  const doAction = async (action) => {
    if (!selected) return;
    setActioning(true);
    try {
      const r = await window.apiFetch(`/api/mutations/${selected.mutId}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      const d = await r.json();
      if (d.success) {
        const next = rows.filter(row => row.mutId !== selected.mutId);
        setRows(next);
        setSelected(next[0] || null);
        toast(action === 'reject' ? `${selected.id} rejected` : `${selected.id} → ${d.stage}`, action === 'reject' ? 'error' : 'success');
      } else { toast('Action failed — please retry', 'error'); }
    } catch { toast('Action failed — please retry', 'error'); }
    setActioning(false);
  };

  const filtered = rows.filter(r => {
    const q = search.toLowerCase();
    return !q || r.id?.toLowerCase().includes(q) || r.uid?.toLowerCase().includes(q) || r.owner?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q);
  });

  const scheduled   = rows.filter(r => getStatus(r.mutId) === 'scheduled').length;
  const completed   = rows.filter(r => getStatus(r.mutId) === 'completed').length;
  const currentChecks = selected ? (checks[selected.mutId] || {}) : {};
  const checkedCount  = Object.values(currentChecks).filter(Boolean).length;
  const selStatus     = selected ? getStatus(selected.mutId) : 'pending';
  const canAdvance    = selStatus === 'completed';

  const filteredRegs = regs.filter(r => {
    const q = regSearch.toLowerCase();
    return !q || r.uid?.toLowerCase().includes(q) || r.owner?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q);
  });

  return (
    <PortalFrame portal="officer" activeKey="visits" crumbs={['Verification', 'Field Visits']}>
      <Toasts/>
      <div className="flex flex-col h-full overflow-hidden">

        {/* ── Mode tabs ── */}
        <div className="flex items-center gap-1 px-5 pt-4 pb-0 border-b shrink-0" style={{ borderColor: 'var(--line)' }}>
          {[
            { key: 'mutations',     label: 'Field Inspections', icon: 'MapPin',   count: rows.length },
            { key: 'registrations', label: 'New Registrations', icon: 'FilePlus', count: regs.length },
          ].map(t => (
            <button key={t.key} onClick={() => setMode(t.key)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors"
                    style={mode === t.key
                      ? { borderColor: '#2b6dd0', color: '#2b6dd0' }
                      : { borderColor: 'transparent', color: 'var(--ink-3)' }}>
              <Icon name={t.icon} size={14}/>
              {t.label}
              {t.count > 0 && (
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{ background: mode === t.key ? '#dde9fb' : 'var(--surface)', color: mode === t.key ? '#1f4d99' : 'var(--ink-3)' }}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Mutations panel ── */}
        {mode === 'mutations' && (
          <div className="flex flex-1 overflow-hidden">
            {/* Left list */}
            <div className="flex flex-col border-r shrink-0" style={{ width: 340, borderColor: 'var(--line)', background: 'var(--bg-2)' }}>
              <div className="px-4 pt-4 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="display text-[20px] text-ink-900 leading-none">Field Visits</div>
                    <div className="text-[11.5px] text-ink-500 mt-1">{rows.length} mutation{rows.length !== 1 ? 's' : ''} in field stage</div>
                  </div>
                  <button onClick={() => { window.downloadCSV('field_visits.csv', filtered.map(r => ({ id: r.id, uid: r.uid, owner: r.owner, address: r.address, visit: getStatus(r.mutId) }))); toast(`Exported ${filtered.length} records`); }}
                          className="btn text-[12px]"><Icon name="Download" size={13}/></button>
                </div>
                <div className="relative">
                  <input className="input-field pl-8 text-[12.5px] w-full" placeholder="Search mutation, UID, address…"
                         value={search} onChange={e => setSearch(e.target.value)}/>
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
                  {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="X" size={11}/></button>}
                </div>
              </div>
              <div className="flex gap-2 px-4 py-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
                <div className="flex-1 text-center p-2 rounded-xl" style={{ background: '#dde9fb' }}>
                  <div className="display text-[22px] text-[#1f4d99] leading-none">{scheduled}</div>
                  <div className="text-[10px] text-[#1f4d99] mt-0.5">Scheduled</div>
                </div>
                <div className="flex-1 text-center p-2 rounded-xl" style={{ background: 'var(--leaf-soft)' }}>
                  <div className="display text-[22px] text-[#0f3b22] leading-none">{completed}</div>
                  <div className="text-[10px] text-[#0f3b22] mt-0.5">Completed</div>
                </div>
                <div className="flex-1 text-center p-2 rounded-xl" style={{ background: rows.filter(r=>(r.days||0)>14).length > 0 ? '#fae0db' : 'var(--surface)' }}>
                  <div className="display text-[22px] leading-none" style={{ color: rows.filter(r=>(r.days||0)>14).length > 0 ? '#b53224' : 'var(--ink-2)' }}>
                    {rows.filter(r => (r.days||0) > 14).length}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: rows.filter(r=>(r.days||0)>14).length > 0 ? '#b53224' : 'var(--ink-3)' }}>SLA breach</div>
                </div>
              </div>
              <div className="flex-1 overflow-auto">
                {loading && <div className="p-6 text-[13px] text-ink-500 text-center">Loading…</div>}
                {!loading && filtered.length === 0 && (
                  <div className="p-6 text-[13px] text-ink-500 text-center">{search ? `No results for "${search}"` : 'No mutations awaiting field inspection.'}</div>
                )}
                {filtered.map(r => {
                  const vs = getStatus(r.mutId);
                  const isSelected = selected?.mutId === r.mutId;
                  const vsIt = VISIT_STATUS[vs];
                  return (
                    <button key={r.mutId} onClick={() => { setSelected(r); setEditNote(false); setNote(''); }}
                            className="w-full text-left px-4 py-3.5 border-b flex flex-col gap-1.5"
                            style={{ borderColor: 'var(--line)', background: isSelected ? 'var(--surface)' : 'transparent',
                                     borderLeft: isSelected ? '3px solid #22a559' : '3px solid transparent' }}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[12.5px] text-ink-900 font-semibold">{r.id}</span>
                        <span className={`text-[11px] font-mono font-semibold ${r.days>14?'text-rose-600':r.days>7?'text-amber-600':'text-ink-500'}`}>{r.days}d{r.days>14?' ⚠':''}</span>
                      </div>
                      <div className="text-[12px] text-ink-700">{r.owner}</div>
                      <div className="text-[11px] text-ink-400 truncate">{r.address || r.uid}</div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium px-2 py-0.5 rounded-full"
                              style={{ color: vsIt.fg, background: vsIt.bg }}>
                          <span className="dot" style={{ background: vsIt.dot, width: 5, height: 5 }}/>{vsIt.label}
                        </span>
                        {vs === 'pending' && <button onClick={e => { e.stopPropagation(); scheduleVisit(r.mutId); }} className="text-[10.5px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--surface)', border: '1px solid var(--line-2)', color: 'var(--ink-2)' }}>Schedule</button>}
                        {vs === 'scheduled' && <button onClick={e => { e.stopPropagation(); markComplete(r.mutId); }} className="text-[10.5px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'var(--leaf-soft)', color: '#0f3b22' }}>Mark done</button>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right detail */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {!selected ? (
                <div className="flex-1 flex items-center justify-center flex-col gap-3 text-ink-400">
                  <Icon name="MapPin" size={36}/><div className="text-[14px]">Select a mutation to manage its field visit</div>
                </div>
              ) : (
                <>
                  <div className="px-7 pt-6 pb-5 border-b shrink-0" style={{ borderColor: 'var(--line)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="font-mono text-[13px] text-ink-500">{selected.id}</span>
                          <VisitBadge status={selStatus}/>
                          {selected.days > 14 && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>SLA breach</span>}
                        </div>
                        <div className="display text-[26px] text-ink-900 leading-tight">{selected.address || selected.uid}</div>
                        <div className="text-[12.5px] text-ink-500 mt-1 font-mono">{selected.uid} · {selected.value}</div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => doAction('reject')} disabled={actioning} className="btn btn-danger"><Icon name="X" size={14}/> {actioning ? '…' : 'Reject'}</button>
                        <button onClick={() => doAction('advance')} disabled={actioning || !canAdvance} className="btn btn-primary" style={!canAdvance ? { opacity: 0.45, cursor: 'not-allowed' } : {}}><Icon name="Check" size={14}/> {actioning ? '…' : 'Advance to Legal'}</button>
                      </div>
                    </div>
                    <div className="mt-4 p-3 rounded-xl flex items-center gap-4"
                         style={{ background: canAdvance ? 'var(--leaf-soft)' : selStatus === 'scheduled' ? '#dde9fb' : 'var(--surface-warm)',
                                  border: `1px solid ${canAdvance ? '#cae6d2' : selStatus === 'scheduled' ? '#bed2f5' : 'var(--line)'}` }}>
                      <div className="flex-1">
                        {selStatus === 'pending'    && <div><div className="text-[12.5px] text-ink-700 font-medium">No visit scheduled yet</div><div className="text-[11px] text-ink-500 mt-0.5">Schedule a site visit before advancing this mutation</div></div>}
                        {selStatus === 'scheduled'  && <div><div className="text-[12.5px] text-ink-700 font-medium">Visit scheduled · {schedDate[selected.mutId] || '—'}</div><div className="text-[11px] text-ink-500 mt-0.5">Mark as completed after the visit is done</div></div>}
                        {selStatus === 'completed'  && <div><div className="text-[12.5px] font-medium" style={{ color: '#0f3b22' }}>Visit completed — ready to advance to Legal Review</div><div className="text-[11px] text-ink-500 mt-0.5">Fill in the checklist and notes, then click Advance</div></div>}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {selStatus === 'pending'   && <button onClick={() => scheduleVisit(selected.mutId)} className="btn btn-primary text-[12px]"><Icon name="Calendar" size={13}/> Schedule</button>}
                        {selStatus === 'scheduled' && <button onClick={() => markComplete(selected.mutId)} className="btn btn-primary text-[12px]"><Icon name="CheckCircle2" size={13}/> Mark complete</button>}
                        {selStatus === 'completed' && <Icon name="CheckCircle2" size={22} style={{ color: '#22a559' }}/>}
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 overflow-auto">
                    <div className="grid grid-cols-2 gap-0 divide-x" style={{ borderColor: 'var(--line)', minHeight: '100%' }}>
                      <div className="p-6 space-y-6">
                        <div className="relative rounded-2xl overflow-hidden" style={{ height: 160 }}>
                          <Aerial variant={1} parcel={true} className="absolute inset-0"/>
                          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 50%, rgba(14,24,18,0.5) 100%)' }}/>
                          <div className="absolute bottom-3 left-4 right-4">
                            <div className="text-[11px] text-white/80 font-mono">{selected.uid}</div>
                            <div className="text-[13px] text-white font-medium truncate">{selected.address || '—'}</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          {[{ l:'Transferor', v:selected.owner },{ l:'Transferee', v:selected.to||'—' },{ l:'Days pending', v:`${selected.days}d`, mono:true, warn:selected.days>14 },{ l:'Est. value', v:selected.value, mono:true }].map((f,i)=>(
                            <div key={i}><div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div><div className={`text-[13px] mt-1 font-medium ${f.mono?'font-mono':''} ${f.warn?'text-rose-600':'text-ink-900'}`}>{f.v}</div></div>
                          ))}
                        </div>
                      </div>
                      <div className="p-6 space-y-6">
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold">Inspection checklist</div>
                            <span className="font-mono text-[11px] text-ink-500">{checkedCount}/{CHECKLIST.length}</span>
                          </div>
                          <div className="space-y-2">
                            {CHECKLIST.map((item, i) => (
                              <label key={i} className="flex items-start gap-3 cursor-pointer p-3 rounded-xl hover:bg-[var(--surface-warm)]" style={{ opacity: selStatus === 'pending' ? 0.45 : 1 }}>
                                <div className="mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0"
                                     style={{ background: currentChecks[i] ? '#22a559' : 'var(--surface)', border: `1.5px solid ${currentChecks[i] ? '#22a559' : 'var(--line-2)'}` }}
                                     onClick={() => selStatus !== 'pending' && toggleCheck(i)}>
                                  {currentChecks[i] && <Icon name="Check" size={10} style={{ color: '#fff' }}/>}
                                </div>
                                <span className="text-[12.5px] text-ink-700 leading-snug">{item}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                        <div className="p-4 rounded-xl" style={{ background: 'var(--leaf-50)', border: '1px solid #cae6d2' }}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-900"><Icon name="MessageSquare" size={12}/> Field observations</div>
                            {!editNote ? <button onClick={() => setEditNote(true)} className="text-[11px] text-ink-700 underline underline-offset-2">Edit</button>
                              : <div className="flex gap-2"><button onClick={() => setEditNote(false)} className="text-[11px] text-ink-500">Cancel</button><button onClick={() => { setEditNote(false); toast('Note saved'); }} className="text-[11px] text-ink-900 font-semibold">Save</button></div>}
                          </div>
                          {editNote
                            ? <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Boundary observations, encroachment details…" className="w-full text-[12px] text-ink-700 leading-relaxed bg-transparent resize-none outline-none" style={{ minHeight: 80 }} autoFocus/>
                            : <div className="text-[12px] text-ink-700 leading-relaxed cursor-text" onClick={() => setEditNote(true)}>{note || <span className="text-ink-400 italic">No observations yet — click Edit to add.</span>}</div>}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Property Registrations panel ── */}
        {mode === 'registrations' && (
          <div className="flex flex-1 overflow-hidden">
            {/* Left list */}
            <div className="flex flex-col border-r shrink-0" style={{ width: 340, borderColor: 'var(--line)', background: 'var(--bg-2)' }}>
              <div className="px-4 pt-4 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
                <div className="display text-[20px] text-ink-900 leading-none mb-1">New Registrations</div>
                <div className="text-[11.5px] text-ink-500 mb-3">{regs.length} pending officer review</div>
                <div className="relative">
                  <input className="input-field pl-8 text-[12.5px] w-full" placeholder="Search owner, UID, address…"
                         value={regSearch} onChange={e => setRegSearch(e.target.value)}/>
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
                  {regSearch && <button onClick={() => setRegSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="X" size={11}/></button>}
                </div>
              </div>
              <div className="flex-1 overflow-auto">
                {regsLoading && <div className="p-6 text-[13px] text-ink-500 text-center">Loading…</div>}
                {!regsLoading && filteredRegs.length === 0 && (
                  <div className="p-6 text-[13px] text-ink-500 text-center">{regSearch ? `No results for "${regSearch}"` : 'No registrations pending review.'}</div>
                )}
                {filteredRegs.map(r => {
                  const isSel = selectedReg?.id === r.id;
                  return (
                    <button key={r.id} onClick={() => { setSelectedReg(r); setAssessedValue(r.declared_value ? String(r.declared_value) : ''); }}
                            className="w-full text-left px-4 py-3.5 border-b flex flex-col gap-1"
                            style={{ borderColor: 'var(--line)', background: isSel ? 'var(--surface)' : 'transparent',
                                     borderLeft: isSel ? '3px solid #2b6dd0' : '3px solid transparent' }}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[12px] text-ink-900 font-semibold">{r.uid}</span>
                        <span className={`text-[11px] font-mono font-semibold ${r.days>7?'text-amber-600':'text-ink-500'}`}>{r.days}d</span>
                      </div>
                      <div className="text-[12px] text-ink-700">{r.owner}</div>
                      <div className="text-[11px] text-ink-400 truncate">{r.address}</div>
                      <div className="text-[11px] font-mono text-ink-500 mt-0.5">
                        Declared: ₹{Number(r.declared_value).toLocaleString('en-IN')} · {r.area_sqft} sq.ft
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right detail */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {!selectedReg ? (
                <div className="flex-1 flex items-center justify-center flex-col gap-3 text-ink-400">
                  <Icon name="MapPin" size={36}/><div className="text-[14px]">Select a registration to inspect and approve</div>
                </div>
              ) : (
                <>
                  {/* Header */}
                  <div className="px-7 pt-6 pb-5 border-b shrink-0" style={{ borderColor: 'var(--line)' }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[13px] text-ink-500">{selectedReg.uid}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: '#dde9fb', color: '#1f4d99' }}>
                            Field Visit
                          </span>
                        </div>
                        <div className="display text-[26px] text-ink-900 leading-tight">{selectedReg.address}</div>
                        <div className="text-[12.5px] text-ink-500 mt-1">{selectedReg.owner} · {selectedReg.city} · {selectedReg.area_sqft?.toLocaleString()} sqft</div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => doRegAction('reject')} disabled={regActioning} className="btn btn-danger">
                          <Icon name="X" size={14}/> {regActioning ? '…' : 'Reject'}
                        </button>
                        <button onClick={() => doRegAction('approve')} disabled={regActioning || !assessedValue}
                                className="btn btn-primary"
                                style={!assessedValue ? { opacity: 0.45, cursor: 'not-allowed' } : {}}>
                          <Icon name="CheckCircle2" size={14}/> {regActioning ? '…' : 'Approve & Activate'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="flex-1 overflow-auto">
                    <div className="grid grid-cols-2 gap-0 divide-x" style={{ borderColor: 'var(--line)', minHeight: '100%' }}>

                      {/* Left: property details + documents */}
                      <div className="p-6 space-y-6">
                        <div className="relative rounded-2xl overflow-hidden" style={{ height: 140 }}>
                          <Aerial variant={1} parcel={true} className="absolute inset-0"/>
                          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 40%, rgba(14,24,18,0.55) 100%)' }}/>
                          <div className="absolute bottom-3 left-4 right-4">
                            <div className="text-[11px] text-white/70 font-mono">{selectedReg.uid}</div>
                            <div className="text-[13px] text-white font-medium truncate">{selectedReg.address}</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          {[
                            { l: 'Owner',            v: selectedReg.owner },
                            { l: 'Survey No.',       v: selectedReg.survey_number, mono: true },
                            { l: 'City',             v: selectedReg.city },
                            { l: 'Area',             v: `${selectedReg.area_sqft?.toLocaleString()} sqft`, mono: true },
                            { l: 'Declared value',   v: `₹${Number(selectedReg.declared_value || 0).toLocaleString('en-IN')}`, mono: true },
                            { l: 'Days pending',     v: `${selectedReg.days}d`, mono: true, warn: selectedReg.days > 7 },
                          ].map((f, i) => (
                            <div key={i}>
                              <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div>
                              <div className={`text-[13px] mt-1 font-medium ${f.mono ? 'font-mono' : ''} ${f.warn ? 'text-amber-600' : 'text-ink-900'}`}>{f.v || '—'}</div>
                            </div>
                          ))}
                        </div>

                        {/* Documents */}
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">
                            Submitted documents ({selectedReg.documents?.length || 0})
                          </div>
                          {(selectedReg.documents || []).length === 0 ? (
                            <div className="text-[12.5px] text-ink-400 italic">No documents submitted.</div>
                          ) : (
                            <div className="space-y-2">
                              {(selectedReg.documents || []).map((doc, i) => (
                                <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                                     style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
                                  <div className="w-8 h-9 rounded-md flex items-center justify-center shrink-0"
                                       style={{ background: 'var(--ink)', color: '#fbf9f0' }}>
                                    <Icon name="FileText" size={13}/>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[12.5px] text-ink-900 font-medium truncate">{doc.name}</div>
                                    <div className="text-[10.5px] text-ink-500 font-mono mt-0.5">{doc.type}</div>
                                  </div>
                                  <button onClick={() => doc.id && window.downloadDoc(doc.id, doc.name)}
                                          className="text-ink-400 hover:text-ink-900 p-1 shrink-0">
                                    <Icon name="Download" size={13}/>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: assessed value + approval */}
                      <div className="p-6 space-y-6">
                        <div className="p-5 rounded-2xl space-y-4" style={{ background: 'var(--leaf-50)', border: '1px solid #cae6d2' }}>
                          <div className="flex items-center gap-2">
                            <Icon name="Calculator" size={14} className="text-leaf-700"/>
                            <div className="text-[12px] font-semibold text-ink-900">Set official assessed value</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-ink-500 mb-1">Citizen declared</div>
                            <div className="display text-[22px] leading-none text-ink-700 font-mono">
                              ₹{Number(selectedReg.declared_value || 0).toLocaleString('en-IN')}
                            </div>
                          </div>
                          <div className="h-px" style={{ background: '#cae6d2' }}/>
                          <div>
                            <label className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold block mb-2">
                              Your assessed value (₹) <span style={{ color: 'var(--red)' }}>*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 text-[13px] font-medium">₹</span>
                              <input type="number" min="1" className="input-field pl-7 w-full font-mono text-[14px]"
                                     placeholder={selectedReg.declared_value || 'Enter amount'}
                                     value={assessedValue} onChange={e => setAssessedValue(e.target.value)}/>
                            </div>
                            {assessedValue && (
                              <div className="text-[11px] text-leaf-700 mt-1.5">
                                Annual tax: ₹{Math.round(Number(assessedValue) * 0.005).toLocaleString('en-IN')} / year (0.5%)
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Inspection checklist */}
                        <div>
                          <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">Field inspection checklist</div>
                          <div className="space-y-2">
                            {CHECKLIST.map((item, i) => (
                              <label key={i} className="flex items-start gap-3 cursor-pointer p-3 rounded-xl hover:bg-[var(--surface-warm)]">
                                <FieldCheckbox label={item}/>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl space-y-2" style={{ background: 'var(--amber-soft)', border: '1px solid #f5ddb0' }}>
                          <div className="text-[11px] font-semibold text-ink-900 flex items-center gap-2">
                            <Icon name="Info" size={13} style={{ color: '#c97a14' }}/> On approval
                          </div>
                          <ul className="text-[12px] text-ink-700 space-y-1">
                            <li>• Property status → <strong>Active / Clear</strong></li>
                            <li>• Assessed value locked as official</li>
                            <li>• Documents marked <strong>Verified</strong></li>
                            <li>• Tax bill: ₹{assessedValue ? Math.round(Number(assessedValue) * 0.005).toLocaleString('en-IN') : '—'} for FY {new Date().getFullYear()}-{new Date().getFullYear() + 1}</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      </div>
    </PortalFrame>
  );
}

function FieldCheckbox({ label }) {
  const [checked, setChecked] = React.useState(false);
  return (
    <>
      <div className="mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0"
           style={{ background: checked ? '#22a559' : 'var(--surface)', border: `1.5px solid ${checked ? '#22a559' : 'var(--line-2)'}` }}
           onClick={() => setChecked(v => !v)}>
        {checked && <Icon name="Check" size={10} style={{ color: '#fff' }}/>}
      </div>
      <span className="text-[12.5px] text-ink-700 leading-snug">{label}</span>
    </>
  );
}

window.OfficerFieldVisits = OfficerFieldVisits;
