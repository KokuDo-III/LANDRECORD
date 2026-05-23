import React from 'react';

const STAGE_ORDER = ['Pending Review','Document Verification','Field Inspection','Legal Review','Senior Review','Approved'];

const STAGE_META = {
  'Pending Review':        { color:'#5a665b', bg:'#efece0', label:'Pending Review' },
  'Document Verification': { color:'#1f4d99', bg:'#dde9fb', label:'Doc Verification' },
  'Field Inspection':      { color:'#0f3b22', bg:'#dbf0e2', label:'Field Inspection' },
  'Legal Review':          { color:'#553a99', bg:'#e6def8', label:'Legal Review' },
  'Senior Review':         { color:'#a85a0c', bg:'#fbeed0', label:'Senior Review' },
  'Approved':              { color:'#0f3b22', bg:'#dbf0e2', label:'Approved' },
  'Rejected':              { color:'#b53224', bg:'#fae0db', label:'Rejected' },
  'Officer Rejected':      { color:'#b53224', bg:'#fae0db', label:'Escalated to Admin' },
  'Closed':                { color:'#5a665b', bg:'#efece0', label:'Permanently Closed' },
};

function StagePill({ stage }) {
  const m = STAGE_META[stage] || { color:'#5a665b', bg:'#efece0', label: stage || '—' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
          style={{color: m.color, background: m.bg}}>
      <span className="w-1.5 h-1.5 rounded-full" style={{background: m.color}}/>
      {m.label}
    </span>
  );
}

function OfficerMutationQueue() {
  const { toast, Toasts } = window.useToast();
  const [rows, setRows]         = React.useState([]);
  const [loading, setLoading]   = React.useState(true);
  const [filter, setFilter]     = React.useState('all');
  const [search, setSearch]     = React.useState('');
  const [selected, setSelected] = React.useState(null);
  const [actioning, setActioning] = React.useState(null); // null | 'advance' | 'reject' | 'send_back' | 'step_back'
  const [note, setNote]         = React.useState('');
  const [page, setPage]         = React.useState(1);
  const PAGE_SIZE = 10;

  const load = () => {
    setLoading(true);
    window.apiFetch('/api/officer/mutations')
      .then(r => r.json())
      .then(d => { setRows(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  React.useEffect(() => { load(); }, []);

  const stageToKey = (s) => {
    const m = {
      'Pending Review':'submitted','Document Verification':'doc',
      'Field Inspection':'field','Legal Review':'legal',
      'Senior Review':'senior','Approved':'approved','Rejected':'rejected'
    };
    return m[s] || 'submitted';
  };

  const doAction = async (action) => {
    if (!selected || actioning) return;
    setActioning(action);
    try {
      const r = await window.apiFetch(`/api/mutations/${selected.mutId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note }),
      });
      const d = await r.json();
      if (!r.ok) {
        toast(d.message || 'Action failed', 'error');
      } else if (d.success) {
        const updated = { ...selected, rawStage: d.stage, stage: stageToKey(d.stage) };
        setRows(prev => prev.map(row => row.mutId === selected.mutId ? { ...row, ...updated } : row));
        setSelected(updated);
        setNote('');
        toast(`${selected.id} → ${d.stage}`);
        if (action === 'reject' || d.stage === 'Approved') setSelected(null);
      }
    } catch (e) {
      toast(e?.message || 'Action failed — please retry', 'error');
    } finally {
      setActioning(null);
    }
  };

  const FILTER_TABS = [
    { k:'all',       l:'All' },
    { k:'submitted', l:'Pending' },
    { k:'doc',       l:'Doc Verification' },
    { k:'field',     l:'Field Inspection' },
    { k:'legal',     l:'Legal Review' },
    { k:'senior',    l:'Senior Review' },
    { k:'approved',  l:'Approved' },
    { k:'rejected',  l:'Rejected' },
  ];

  const filtered = rows.filter(r => {
    const matchStage = filter === 'all' || r.stage === filter;
    const q = search.toLowerCase();
    const matchSearch = !q || r.id?.toLowerCase().includes(q) || r.uid?.toLowerCase().includes(q) || r.owner?.toLowerCase().includes(q);
    return matchStage && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  const pending  = rows.filter(r => !['approved','rejected'].includes(r.stage)).length;
  const breaches = rows.filter(r => (r.days||0) > 14 && !['approved','rejected'].includes(r.stage)).length;
  const resolved = rows.filter(r => ['approved','rejected'].includes(r.stage)).length;
  const avgDays  = pending ? (rows.filter(r=>!['approved','rejected'].includes(r.stage)).reduce((s,r)=>s+(r.days||0),0)/pending).toFixed(1) : 0;

  const timeline = selected ? (() => {
    if (selected.rawStage === 'Rejected') return STAGE_ORDER.map((s,i) => ({ label: s, done:false, active:false, rejected: i===0 }));
    const cur = STAGE_ORDER.indexOf(selected.rawStage);
    return STAGE_ORDER.map((s,i) => ({ label:s, done:i<cur, active:i===cur, rejected:false }));
  })() : [];

  return (
    <PortalFrame portal="officer" activeKey="mutations" crumbs={['Workload','Mutation Queue']}>
      <Toasts/>
      <PageHeader
        eyebrow="Verification workflow"
        title={<>Mutation <span className="display-italic">queue</span></>}
        subtitle="Process ownership transfer requests through the 7-stage verification workflow."
        action={
          <div className="flex gap-2">
            <div className="relative">
              <input className="input-field pl-9 text-[13px]" placeholder="Search ID, UID, owner…"
                     value={search} onChange={e=>{ setSearch(e.target.value); setPage(1); }} style={{width:220}}/>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
              {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="X" size={12}/></button>}
            </div>
            <button onClick={()=>{ window.downloadCSV('mutations.csv', filtered.map(r=>({id:r.id,uid:r.uid,owner:r.owner,stage:r.rawStage,days:r.days}))); toast('Exported'); }} className="btn">
              <Icon name="Download" size={14}/> Export
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label:'Pending in queue',    value: pending,  icon:'Inbox',         color:'#2b6dd0', sub:'open mutations' },
            { label:'Avg. days pending',   value: avgDays,  icon:'Clock',         color:'#c97a14', sub:'across open queue' },
            { label:'SLA breaches (>14d)', value: breaches, icon:'AlertTriangle', color:'#b53224', sub:'need urgent action' },
            { label:'Resolved total',      value: resolved, icon:'CheckCircle2',  color:'#22a559', sub:'approved + rejected' },
          ].map((k,i) => (
            <div key={i} className="panel p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                   style={{background:`${k.color}18`, color:k.color}}>
                <Icon name={k.icon} size={20}/>
              </div>
              <div>
                <div className="text-[11px] text-ink-500 uppercase tracking-wider">{k.label}</div>
                <div className="text-[28px] font-bold text-ink-900 leading-tight font-mono">{k.value}</div>
                <div className="text-[11px] text-ink-400">{k.sub}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          {FILTER_TABS.map(t => {
            const count = t.k === 'all' ? rows.length : rows.filter(r=>r.stage===t.k).length;
            return (
              <button key={t.k} onClick={()=>{ setFilter(t.k); setPage(1); }}
                      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium"
                      style={filter===t.k
                        ? {background:'var(--ink)', color:'#fbf9f0'}
                        : {background:'var(--surface)', color:'var(--ink-2)', border:'1px solid var(--line-2)'}}>
                {t.l}
                <span className="font-mono text-[10.5px] opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Main layout: table + detail panel */}
        <div className="flex gap-5 items-start">

          {/* Table */}
          <div className="flex-1 min-w-0 panel overflow-hidden">
            {loading ? (
              <div className="flex items-center justify-center py-20 text-ink-400">
                <Icon name="Loader" size={20} className="animate-spin mr-3"/> Loading mutations…
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)'}}>
                  <Icon name="Inbox" size={24} className="text-ink-400"/>
                </div>
                <div className="text-[15px] font-semibold text-ink-900">No mutations found</div>
                <div className="text-[13px] text-ink-400">
                  {search ? `No results for "${search}"` : 'No mutations in this stage.'}
                </div>
              </div>
            ) : (
              <>
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>Mutation ID</th>
                      <th>Property UID</th>
                      <th>Transferor</th>
                      <th>Stage</th>
                      <th>Filed</th>
                      <th>Days</th>
                      <th>Priority</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map(r => (
                      <tr key={r.mutId}
                          className="cursor-pointer hover:bg-[var(--surface-warm)] transition-colors"
                          style={selected?.mutId===r.mutId ? {background:'var(--leaf-50)'} : {}}
                          onClick={() => setSelected(r)}>
                        <td><span className="font-mono text-[12.5px] text-ink-900 font-semibold">{r.id}</span></td>
                        <td><span className="font-mono text-[12px] text-ink-500">{r.uid}</span></td>
                        <td className="font-medium text-ink-900">{r.owner}</td>
                        <td><StagePill stage={r.rawStage}/></td>
                        <td className="font-mono text-[12px] text-ink-500">{r.filed}</td>
                        <td>
                          <span className={`font-mono text-[12.5px] font-semibold ${(r.days||0)>14?'text-rose-600':(r.days||0)>7?'text-amber-600':'text-ink-700'}`}>
                            {r.days}d {(r.days||0)>14 && <span className="text-[10px]">⚠</span>}
                          </span>
                        </td>
                        <td><StatusBadge status={r.priority}/></td>
                        <td className="text-right">
                          <button onClick={e=>{ e.stopPropagation(); setSelected(r); }}
                                  className="btn text-[12px] px-2.5 py-1">
                            <Icon name="Eye" size={13}/> Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination */}
                <div className="flex items-center justify-between px-5 py-3 border-t" style={{borderColor:'var(--line)'}}>
                  <span className="text-[12px] text-ink-500">
                    {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn px-2.5" style={page===1?{opacity:.4}:{}}><Icon name="ChevronLeft" size={14}/></button>
                    <span className="text-[12.5px] font-mono px-2 text-ink-700">{page} / {totalPages}</span>
                    <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="btn px-2.5" style={page===totalPages?{opacity:.4}:{}}><Icon name="ChevronRight" size={14}/></button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Detail Panel */}
          {selected ? (
            <div className="w-[400px] shrink-0 panel overflow-hidden flex flex-col" style={{maxHeight:'80vh', position:'sticky', top:24}}>

              {/* Panel header */}
              <div className="p-5 border-b flex items-start justify-between gap-3" style={{borderColor:'var(--line)'}}>
                <div>
                  <div className="font-mono text-[12px] text-ink-500 mb-1">{selected.id}</div>
                  <div className="text-[15px] font-bold text-ink-900 leading-tight">{selected.address || selected.uid}</div>
                  <div className="font-mono text-[12px] text-ink-500 mt-1">{selected.uid} · {selected.value}</div>
                  <div className="mt-2"><StagePill stage={selected.rawStage}/></div>
                </div>
                <button onClick={()=>setSelected(null)} className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                        style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
                  <Icon name="X" size={14}/>
                </button>
              </div>

              <div className="flex-1 overflow-auto p-5 space-y-5">

                {/* Parties */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label:'Transferor', value: selected.owner },
                    { label:'Transferee', value: selected.to || '—' },
                    { label:'Est. value',  value: selected.value },
                    { label:'Days pending', value: `${selected.days}d ${(selected.days||0)>14?'⚠ SLA breach':''}` },
                  ].map(f => (
                    <div key={f.label} className="p-3 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-1">{f.label}</div>
                      <div className={`text-[13px] font-semibold ${f.label==='Days pending'&&(selected.days||0)>14?'text-rose-600':'text-ink-900'}`}>{f.value}</div>
                    </div>
                  ))}
                </div>

                {/* Documents */}
                <div>
                  <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-2">
                    Documents ({(selected.documents||[]).length})
                  </div>
                  {(selected.documents||[]).length === 0 ? (
                    <div className="rounded-xl p-4" style={{background:'var(--red-soft)', border:'1.5px solid rgba(181,50,36,0.25)'}}>
                      <div className="flex items-center gap-2 mb-1">
                        <Icon name="AlertTriangle" size={15} style={{color:'#b53224'}}/>
                        <span className="text-[13px] font-bold" style={{color:'#b53224'}}>No documents uploaded</span>
                      </div>
                      <div className="text-[12px] leading-relaxed" style={{color:'#7a1a10'}}>
                        Citizen has not attached any supporting documents. You cannot advance this mutation — use <strong>Send Back to Citizen</strong> to request them.
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(selected.documents||[]).map((d,i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-xl"
                             style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                               style={{background:'var(--ink)', color:'#fbf9f0'}}>
                            <Icon name="FileText" size={13}/>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[12.5px] font-medium text-ink-900 truncate">{d.name}</div>
                            <div className="text-[11px] text-ink-500">{d.type}</div>
                          </div>
                          <StatusBadge status={d.status==='Verified'?'verified':'pending'}/>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timeline */}
                <div>
                  <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-3">Workflow progress</div>
                  <div className="relative">
                    <div className="absolute left-[11px] top-0 bottom-0 w-px" style={{background:'var(--line-2)'}}/>
                    <div className="space-y-3">
                      {timeline.map((st,i) => (
                        <div key={i} className="relative flex gap-3 items-center">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center z-10 shrink-0"
                               style={st.done    ? {background:'#22a559', color:'#fff'}
                                    : st.active  ? {background:'var(--ink)', color:'#fbf9f0', boxShadow:'0 0 0 3px rgba(14,24,18,0.10)'}
                                    : st.rejected? {background:'#b53224', color:'#fff'}
                                    :              {background:'#fff', border:'1px solid var(--line-2)', color:'var(--mute)'}}>
                            {st.done ? <Icon name="Check" size={11}/> :
                             st.rejected ? <Icon name="X" size={11}/> :
                             <span className="text-[10px] font-mono">{i+1}</span>}
                          </div>
                          <span className={`text-[12.5px] ${st.active?'font-semibold text-ink-900':st.done?'text-ink-600':'text-ink-400'}`}>
                            {st.label}
                            {st.active && <span className="ml-2 text-[10.5px] font-normal text-ink-400">← current</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="border-t" style={{borderColor:'var(--line)', background:'var(--surface-warm)'}}>
                {selected.stage !== 'approved' && selected.stage !== 'rejected' && selected.rawStage !== 'Officer Rejected' && selected.rawStage !== 'Closed' ? (
                  <>
                    <div className="px-4 pt-3 pb-2">
                      <textarea value={note} onChange={e=>setNote(e.target.value)}
                        placeholder="Add a note for send back or escalation (required for reject)…"
                        className="w-full text-[12px] text-ink-700 leading-relaxed outline-none resize-none rounded-xl p-3"
                        style={{background:'var(--surface)', border:'1px solid var(--line)', minHeight:64}}/>
                    </div>
                    <div className="px-4 pb-4 grid grid-cols-2 gap-2">
                      <button onClick={()=>{ if(!note.trim()){toast('Add a note before escalating','error');return;} doAction('reject'); }}
                              disabled={!!actioning}
                              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[12px] font-semibold"
                              style={{background:'var(--red-soft)', color:'#b53224', border:'1.5px solid rgba(181,50,36,0.25)', opacity: actioning&&actioning!=='reject'?.6:1}}>
                        <Icon name="AlertTriangle" size={13}/> {actioning==='reject'?'Escalating…':'Escalate to Admin'}
                      </button>
                      <button onClick={()=>{ if(!note.trim()){toast('Add a note before sending back','error');return;} doAction('send_back'); }}
                              disabled={!!actioning}
                              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[12px] font-semibold"
                              style={{background:'var(--amber-soft)', color:'#a85a0c', border:'1.5px solid #ecd49c', opacity: actioning&&actioning!=='send_back'?.6:1}}>
                        <Icon name="RotateCcw" size={13}/> {actioning==='send_back'?'Sending back…':'Send Back to Citizen'}
                      </button>
                      <button onClick={()=>{ if(!note.trim()){toast('Add a note before stepping back','error');return;} doAction('step_back'); }}
                              disabled={!!actioning || selected.rawStage === 'Pending Review'}
                              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[12px] font-semibold"
                              style={selected.rawStage==='Pending Review'
                                ? {background:'var(--surface)', color:'var(--mute)', border:'1px solid var(--line)', opacity:.4, pointerEvents:'none'}
                                : {background:'var(--surface)', color:'var(--ink-2)', border:'1px solid var(--line-2)', opacity: actioning&&actioning!=='step_back'?.6:1}}>
                        <Icon name="ArrowLeft" size={13}/> {actioning==='step_back'?'Stepping back…':'Step Back'}
                      </button>
                      <button onClick={()=>doAction('advance')}
                              disabled={!!actioning || (selected.documents||[]).length === 0}
                              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[12px] font-semibold btn-primary"
                              style={(selected.documents||[]).length===0?{opacity:.4, pointerEvents:'none'}:{opacity: actioning&&actioning!=='advance'?.6:1}}>
                        <Icon name="ArrowRight" size={13}/> {actioning==='advance'?'Advancing…':'Advance Stage'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="p-4 text-center text-[13px] text-ink-400">
                    <StagePill stage={selected.rawStage}/> <span className="ml-2">No further action needed</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="w-[400px] shrink-0 panel flex flex-col items-center justify-center py-16 gap-3"
                 style={{position:'sticky', top:24}}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)'}}>
                <Icon name="MousePointer" size={22} className="text-ink-400"/>
              </div>
              <div className="text-[14px] font-semibold text-ink-900">Select a mutation</div>
              <div className="text-[12.5px] text-ink-400 text-center px-6">Click any row to review details, documents and advance the workflow.</div>
            </div>
          )}
        </div>
      </div>
    </PortalFrame>
  );
}

window.OfficerMutationQueue = OfficerMutationQueue;
