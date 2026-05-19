import React from 'react';

const CHECKLIST = [
  'Sale deed is registered and stamp duty paid',
  'Encumbrance certificate is clear of dues',
  'Identity documents match property records',
  'No-objection certificate is valid and signed',
];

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
        {/* Header */}
        <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--line)', display:'flex', alignItems:'center', gap:12, background:'var(--ink)' }}>
          <Icon name="FileText" size={16} style={{ color:'#fbf9f0' }}/>
          <div style={{ flex:1, color:'#fbf9f0', fontWeight:600, fontSize:13, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {doc.n}
          </div>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,0.1)', border:'none', borderRadius:8, width:30, height:30,
                                             display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'rgba(255,255,255,0.7)' }}>
            <Icon name="X" size={14}/>
          </button>
        </div>
        {/* Viewer */}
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
            <iframe src={blobUrl} title={doc.n}
                    style={{ width:'100%', height:'100%', border:'none' }}
                    onLoad={() => setLoading(false)}/>
          )}
        </div>
      </div>
    </div>
  );
}

function OfficerDocumentReview() {
  const { toast, Toasts } = window.useToast();
  const [rows, setRows]           = React.useState([]);
  const [loading, setLoading]     = React.useState(true);
  const [search, setSearch]       = React.useState('');
  const [selected, setSelected]   = React.useState(null);
  const [actioning, setActioning] = React.useState(false);
  const [docStates, setDocStates]     = React.useState({});
  const [checks, setChecks]           = React.useState({});
  const [note, setNote]               = React.useState('');
  const [editNote, setEditNote]       = React.useState(false);
  const [viewingDoc, setViewingDoc] = React.useState(null);

  React.useEffect(() => {
    window.apiFetch('/api/officer/mutations')
      .then(r => r.json())
      .then(d => {
        const docRows = (Array.isArray(d) ? d : []).filter(r => r.stage === 'doc');
        setRows(docRows);
        if (docRows.length) setSelected(docRows[0]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const mapApiDoc = (d) => ({
    id: d.id,
    n: d.name,
    s: d.status || 'pending',
    m: [d.type, d.size].filter(Boolean).join(' · ') || 'Uploaded document',
  });

  const getDocs = (row) => {
    if (!row) return [];
    if (docStates[row.mutId]) return docStates[row.mutId];
    const apiDocs = row.documents || [];
    return apiDocs.map(mapApiDoc);
  };

  const toggleDoc = async (doc) => {
    if (!selected) return;
    const newStatus = doc.s === 'verified' ? 'pending' : 'verified';
    const newMeta   = newStatus === 'verified' ? 'Manually verified' : 'Manually unverified';
    setDocStates(prev => {
      const docs = getDocs(selected).map(d =>
        d.n === doc.n ? { ...d, s: newStatus, m: newMeta } : d
      );
      return { ...prev, [selected.mutId]: docs };
    });
    if (doc.id) {
      try {
        await window.apiFetch(`/api/documents/${doc.id}/verify`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus }),
        });
      } catch (_) {}
    }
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
        const stageLabel = {
          'Field Inspection': 'Field Inspection',
          'Legal Review': 'Legal Review',
          'Senior Review': 'Senior Review',
          'Approved': 'Approved ✓',
          'Rejected': 'Rejected',
        }[d.stage] || d.stage;
        if (action === 'reject') {
          toast(`${selected.id} has been rejected`, 'error');
        } else {
          toast(`${selected.id} advanced → ${stageLabel}`, 'success');
        }
        // Remove from doc-review list after short delay so user sees the toast
        setTimeout(() => {
          setRows(prev => {
            const next = prev.filter(row => row.mutId !== selected.mutId);
            setSelected(next[0] || null);
            return next;
          });
        }, 1200);
      } else {
        toast(d.message || 'Action failed — please retry', 'error');
      }
    } catch (e) {
      toast('Network error — please retry', 'error');
    }
    setActioning(false);
  };

  const filtered = rows.filter(r => {
    const q = search.toLowerCase();
    return !q
      || r.id?.toLowerCase().includes(q)
      || r.uid?.toLowerCase().includes(q)
      || r.owner?.toLowerCase().includes(q)
      || r.to?.toLowerCase().includes(q)
      || r.address?.toLowerCase().includes(q);
  });

  const currentDocs     = selected ? getDocs(selected) : [];
  const verifiedCount   = currentDocs.filter(d => d.s === 'verified').length;
  const allVerified     = verifiedCount === currentDocs.length && currentDocs.length > 0;
  const currentChecks   = selected ? (checks[selected.mutId] || {}) : {};
  const checkedCount    = Object.values(currentChecks).filter(Boolean).length;

  return (
    <PortalFrame portal="officer" activeKey="docs" crumbs={['Verification', 'Document Review']}>
      <Toasts/>
      {viewingDoc && <DocViewerPanel doc={viewingDoc} onClose={() => setViewingDoc(null)}/>}
      <div className="flex h-full overflow-hidden">

        {/* ── Left: list pane ── */}
        <div className="flex flex-col border-r shrink-0" style={{ width: 340, borderColor: 'var(--line)', background: 'var(--bg-2)' }}>
          {/* Header */}
          <div className="px-4 pt-5 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="display text-[20px] text-ink-900 leading-none">Doc Review</div>
                <div className="text-[11.5px] text-ink-500 mt-1">{rows.length} mutation{rows.length !== 1 ? 's' : ''} awaiting</div>
              </div>
              <button onClick={() => { window.downloadCSV('doc_review.csv', filtered.map(r => ({ id: r.id, uid: r.uid, owner: r.owner, days: r.days }))); toast(`Exported ${filtered.length} records`); }}
                      className="btn text-[12px]"><Icon name="Download" size={13}/></button>
            </div>
            <div className="relative">
              <input className="input-field pl-8 text-[12.5px] w-full" placeholder="Search mutation, UID, owner…"
                     value={search} onChange={e => setSearch(e.target.value)}/>
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
              {search && <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="X" size={11}/></button>}
            </div>
          </div>

          {/* KPI pills */}
          <div className="flex gap-2 px-4 py-2.5 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: '#dde9fb' }}>
              <div className="display text-[22px] text-[#1f4d99] leading-none">{rows.length}</div>
              <div className="text-[10px] text-[#1f4d99] mt-0.5">Total</div>
            </div>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: rows.filter(r=>(r.days||0)>14).length > 0 ? '#fae0db' : 'var(--surface)' }}>
              <div className="display text-[22px] leading-none" style={{ color: rows.filter(r=>(r.days||0)>14).length > 0 ? '#b53224' : 'var(--ink-2)' }}>
                {rows.filter(r => (r.days||0) > 14).length}
              </div>
              <div className="text-[10px] mt-0.5" style={{ color: rows.filter(r=>(r.days||0)>14).length > 0 ? '#b53224' : 'var(--ink-3)' }}>SLA breach</div>
            </div>
            <div className="flex-1 text-center p-2 rounded-xl" style={{ background: 'var(--surface)' }}>
              <div className="display text-[22px] text-ink-700 leading-none">
                {rows.length ? (rows.reduce((s,r)=>s+(r.days||0),0)/rows.length).toFixed(1) : '—'}
              </div>
              <div className="text-[10px] text-ink-400 mt-0.5">Avg days</div>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-auto">
            {loading && <div className="p-6 text-[13px] text-ink-500 text-center">Loading…</div>}
            {!loading && filtered.length === 0 && (
              <div className="p-6 text-[13px] text-ink-500 text-center">{search ? `No results for "${search}"` : 'No mutations awaiting document review.'}</div>
            )}
            {filtered.map(r => {
              const docs  = getDocs(r);
              const vCount = docs.filter(d => d.s === 'verified').length;
              const isSelected = selected?.mutId === r.mutId;
              return (
                <button key={r.mutId} onClick={() => { setSelected(r); setEditNote(false); setNote(''); }}
                        className="w-full text-left px-4 py-3.5 border-b flex flex-col gap-1.5"
                        style={{ borderColor: 'var(--line)', background: isSelected ? 'var(--surface)' : 'transparent',
                                 borderLeft: isSelected ? '3px solid #2b6dd0' : '3px solid transparent' }}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12.5px] text-ink-900 font-semibold">{r.id}</span>
                    <span className={`text-[11px] font-mono font-semibold ${r.days>14?'text-rose-600':r.days>7?'text-amber-600':'text-ink-500'}`}>
                      {r.days}d{r.days>14?' ⚠':''}
                    </span>
                  </div>
                  <div className="text-[12px] text-ink-700">{r.owner}</div>
                  <div className="font-mono text-[10.5px] text-ink-400">{r.uid}</div>
                  {/* Doc progress bar */}
                  <div className="mt-1">
                    <div className="flex items-center justify-between text-[10px] text-ink-500 mb-1">
                      <span>Documents</span>
                      <span className="font-mono">{vCount}/{docs.length}</span>
                    </div>
                    <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--line-2)' }}>
                      <div className="h-full rounded-full transition-all"
                           style={{ width: `${(vCount/docs.length)*100}%`, background: vCount === docs.length ? '#22a559' : '#2b6dd0' }}/>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right: detail pane ── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center flex-col gap-3 text-ink-400">
              <Icon name="FileCheck" size={36}/>
              <div className="text-[14px]">Select a mutation to review its documents</div>
            </div>
          ) : (
            <>
              {/* Detail header */}
              <div className="px-7 pt-6 pb-5 border-b shrink-0" style={{ borderColor: 'var(--line)' }}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-mono text-[13px] text-ink-500">{selected.id}</span>
                      <StatusBadge status={selected.priority}/>
                      {selected.days > 14 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}>
                          SLA breach
                        </span>
                      )}
                    </div>
                    <div className="display text-[26px] text-ink-900 leading-tight">{selected.address || selected.uid}</div>
                    <div className="text-[12.5px] text-ink-500 mt-1 font-mono">{selected.uid} · {selected.value}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => doAction('reject')} disabled={actioning}
                            className="btn btn-danger">
                      <Icon name="X" size={14}/> {actioning ? '…' : 'Reject'}
                    </button>
                    <button onClick={() => doAction('advance')} disabled={actioning}
                            className="btn btn-primary">
                      <Icon name="Check" size={14}/> {actioning ? '…' : 'Advance to Field'}
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 p-3 rounded-xl flex items-center gap-4"
                     style={{ background: allVerified ? 'var(--leaf-soft)' : '#f0f5ff', border: `1px solid ${allVerified ? '#cae6d2' : '#bed2f5'}` }}>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-[12px] mb-1.5">
                      <span className="text-ink-700 font-medium">{verifiedCount} of {currentDocs.length} documents verified</span>
                      <span className="font-mono font-bold text-[13px]" style={{ color: allVerified ? '#22a559' : '#2b6dd0' }}>
                        {currentDocs.length ? Math.round((verifiedCount / currentDocs.length) * 100) : 0}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--line-2)' }}>
                      <div className="h-full rounded-full transition-all"
                           style={{ width: `${(verifiedCount/currentDocs.length)*100}%`, background: allVerified ? '#22a559' : '#2b6dd0' }}/>
                    </div>
                  </div>
                  {allVerified && <div className="shrink-0 text-[#22a559]"><Icon name="CheckCircle2" size={20}/></div>}
                </div>
              </div>

              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-2 gap-0 divide-x" style={{ borderColor: 'var(--line)', minHeight: '100%' }}>

                  {/* Left column: parties + documents */}
                  <div className="p-6 space-y-6">

                    {/* Parties */}
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        { l: 'Transferor',  v: selected.owner },
                        { l: 'Transferee',  v: selected.to || '—' },
                        { l: 'Days pending', v: `${selected.days}d`, mono: true, warn: selected.days > 14 },
                        { l: 'Est. value',  v: selected.value, mono: true },
                      ].map((f, i) => (
                        <div key={i}>
                          <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div>
                          <div className={`text-[13px] mt-1 font-medium ${f.mono ? 'font-mono' : ''} ${f.warn ? 'text-rose-600' : 'text-ink-900'}`}>{f.v}</div>
                        </div>
                      ))}
                    </div>

                    {/* Documents */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold">Documents</div>
                      </div>
                      {currentDocs.length === 0 && (
                        <div className="flex flex-col items-center py-8 gap-2 rounded-xl" style={{ background: 'var(--surface)' }}>
                          <Icon name="FileX" size={28} className="text-ink-400"/>
                          <div className="text-[12.5px] text-ink-400">No documents uploaded for this mutation</div>
                        </div>
                      )}
                      <div className="space-y-2">
                        {currentDocs.map((doc, i) => (
                          <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                               style={{ background: doc.s === 'verified' ? 'var(--leaf-soft)' : 'var(--surface-warm)', border: `1px solid ${doc.s === 'verified' ? '#cae6d2' : 'var(--line)'}` }}>
                            <div className="w-9 h-10 rounded-md flex items-center justify-center shrink-0"
                                 style={{ background: 'var(--ink)', color: '#fbf9f0' }}>
                              <Icon name="FileText" size={13}/>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12.5px] text-ink-900 font-medium truncate">{doc.n}</div>
                              <div className="text-[10.5px] text-ink-500 font-mono mt-0.5">{doc.m}</div>
                            </div>
                            <button onClick={() => toggleDoc(doc)}
                                    className="text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0"
                                    style={doc.s === 'verified'
                                      ? { background: 'var(--red-soft)', color: 'var(--red)' }
                                      : { background: '#dde9fb', color: '#1f4d99' }}>
                              {doc.s === 'verified' ? 'Unverify' : 'Verify'}
                            </button>
                            <button onClick={() => setViewingDoc(doc)}
                                    className="text-[11px] px-2.5 py-1 rounded-full font-semibold shrink-0"
                                    style={{ background: '#dde9fb', color: '#1f4d99' }}>
                              <Icon name="Eye" size={11}/> View
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right column: checklist + note */}
                  <div className="p-6 space-y-6">

                    {/* Checklist */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold">Review checklist</div>
                        <span className="font-mono text-[11px] text-ink-500">{checkedCount}/{CHECKLIST.length}</span>
                      </div>
                      <div className="space-y-2.5">
                        {CHECKLIST.map((item, i) => (
                          <label key={i} className="flex items-start gap-3 cursor-pointer p-3 rounded-xl hover:bg-[var(--surface-warm)]">
                            <div className="mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0"
                                 style={{ background: currentChecks[i] ? '#22a559' : 'var(--surface)', border: `1.5px solid ${currentChecks[i] ? '#22a559' : 'var(--line-2)'}` }}
                                 onClick={() => toggleCheck(i)}>
                              {currentChecks[i] && <Icon name="Check" size={10} style={{ color: '#fff' }}/>}
                            </div>
                            <span className="text-[12.5px] text-ink-700 leading-snug">{item}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Officer note */}
                    <div className="p-4 rounded-xl" style={{ background: 'var(--leaf-50)', border: '1px solid #cae6d2' }}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-900">
                          <Icon name="MessageSquare" size={12}/> Officer note
                        </div>
                        {!editNote
                          ? <button onClick={() => setEditNote(true)} className="text-[11px] text-ink-700 underline underline-offset-2">Edit</button>
                          : <div className="flex gap-2">
                              <button onClick={() => setEditNote(false)} className="text-[11px] text-ink-500">Cancel</button>
                              <button onClick={() => { setEditNote(false); toast('Note saved'); }} className="text-[11px] text-ink-900 font-semibold">Save</button>
                            </div>
                        }
                      </div>
                      {editNote
                        ? <textarea value={note} onChange={e => setNote(e.target.value)}
                            placeholder="Document remarks, discrepancies, follow-up items…"
                            className="w-full text-[12px] text-ink-700 leading-relaxed bg-transparent resize-none outline-none"
                            style={{ minHeight: 80 }} autoFocus/>
                        : <div className="text-[12px] text-ink-700 leading-relaxed cursor-text" onClick={() => setEditNote(true)}>
                            {note || <span className="text-ink-400 italic">No note yet — click Edit to add one.</span>}
                          </div>
                      }
                    </div>

                    {/* Workflow position */}
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-ink-500 font-semibold mb-3">Stage</div>
                      <div className="flex items-center gap-1.5">
                        {['Submitted','Doc Review','Field','Legal','Senior','Done'].map((s, i, arr) => (
                          <React.Fragment key={s}>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold"
                                   style={i === 1 ? { background: '#2b6dd0', color: '#fff' }
                                        : i < 1  ? { background: '#22a559', color: '#fff' }
                                        :           { background: 'var(--line)', color: 'var(--ink-3)' }}>
                                {i < 1 ? <Icon name="Check" size={10}/> : i + 1}
                              </div>
                              <div className="text-[9px] text-ink-400 whitespace-nowrap">{s}</div>
                            </div>
                            {i < arr.length - 1 && (
                              <div className="flex-1 h-px mb-4" style={{ background: i < 1 ? '#22a559' : 'var(--line-2)' }}/>
                            )}
                          </React.Fragment>
                        ))}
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

window.OfficerDocumentReview = OfficerDocumentReview;
