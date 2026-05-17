import React from 'react';

function StageBadge({ stage }) {
  const map = {
    submitted: { fg:'#5a665b', bg:'#efece0', dot:'#8a8f82', l:'Submitted' },
    doc:       { fg:'#1f4d99', bg:'#dde9fb', dot:'#2b6dd0', l:'Doc Verification' },
    field:     { fg:'#0f3b22', bg:'#dbf0e2', dot:'#22a559', l:'Field Verification' },
    legal:     { fg:'#553a99', bg:'#e6def8', dot:'#7a55d6', l:'Legal Review' },
    senior:    { fg:'#a85a0c', bg:'#fbeed0', dot:'#c97a14', l:'Senior Review' },
    approved:  { fg:'#0f3b22', bg:'#dbf0e2', dot:'#22a559', l:'Approved' },
    rejected:  { fg:'#b53224', bg:'#fae0db', dot:'#b53224', l:'Rejected' },
  };
  const it = map[stage] || { fg:'#5a665b', bg:'#efece0', dot:'#8a8f82', l: stage || '—' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{color: it.fg, background: it.bg}}>
      <span className="dot" style={{background: it.dot}}/>{it.l}
    </span>
  );
}

// Build the 7-stage workflow timeline from the current rawStage
const STAGE_ORDER = ['Pending Review','Document Verification','Field Inspection','Legal Review','Senior Review','Approved'];
const STAGE_LABELS = {
  'Pending Review':       'Submitted',
  'Document Verification':'Doc Verification',
  'Field Inspection':     'Field Verification',
  'Legal Review':         'Legal Review',
  'Senior Review':        'Senior Review',
  'Approved':             'Mutation Registered',
};

function buildTimeline(rawStage) {
  if (rawStage === 'Rejected') {
    return STAGE_ORDER.map((s, i) => ({
      label: STAGE_LABELS[s],
      done: false, active: false, rejected: i === 0,
      who: '—', when: i === 0 ? 'Rejected' : 'Cancelled',
    }));
  }
  const current = STAGE_ORDER.indexOf(rawStage);
  return STAGE_ORDER.map((s, i) => ({
    label: STAGE_LABELS[s],
    done:   i < current,
    active: i === current,
    rejected: false,
    who: i < current ? 'System / Officer' : i === current ? 'In progress' : '—',
    when: i < current ? 'Completed' : i === current ? 'In progress' : 'Pending',
  }));
}

function OfficerMutationQueue() {
  const { toast, Toasts } = window.useToast();
  const [rows, setRows]       = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter]   = React.useState('all');
  const [search, setSearch]   = React.useState('');
  const [open, setOpen]       = React.useState(false);
  const [selected, setSelected] = React.useState(null);
  const [actioning, setActioning] = React.useState(false);
  const [note, setNote]       = React.useState('');
  const [editNote, setEditNote] = React.useState(false);
  const [page, setPage]       = React.useState(1);
  const PAGE_SIZE = 10;

  React.useEffect(() => {
    setLoading(true);
    window.apiFetch('/api/officer/mutations')
      .then(r => r.json())
      .then(d => { setRows(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // Real KPIs derived from actual rows
  const kpis = React.useMemo(() => {
    const pending  = rows.filter(r => r.stage !== 'approved' && r.stage !== 'rejected');
    const avgDays  = pending.length ? (pending.reduce((s,r) => s + (r.days||0), 0) / pending.length).toFixed(1) : '0';
    const breaches = rows.filter(r => (r.days||0) > 14 && r.stage !== 'approved' && r.stage !== 'rejected').length;
    const resolved = rows.filter(r => r.stage === 'approved' || r.stage === 'rejected').length;
    return [
      { l:'Pending in queue',   v: pending.length,  c:'#2b6dd0', i:'Inbox',         s:'open mutations', filterKey:'all' },
      { l:'Avg. days pending',  v: avgDays,          c:'#c97a14', i:'Clock',         s:'across open queue', filterKey:null },
      { l:'SLA breaches (>14d)',v: breaches,         c:'#b53224', i:'AlertTriangle', s:'need urgent action', filterKey:'sla' },
      { l:'Resolved total',     v: resolved,         c:'#22a559', i:'CheckCircle2',  s:'approved + rejected', filterKey:'approved' },
    ];
  }, [rows]);

  const openRow = (r) => {
    setSelected(r);
    setNote('');
    setEditNote(false);
    setOpen(true);
  };

  const stageToKey = (s) => {
    const m = { 'Pending Review':'submitted','Document Verification':'doc','Field Inspection':'field','Legal Review':'legal','Senior Review':'senior','Approved':'approved','Rejected':'rejected' };
    return m[s] || 'doc';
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
        const updated = { ...selected, rawStage: d.stage, stage: stageToKey(d.stage) };
        setRows(prev => prev.map(row => row.mutId === selected.mutId ? { ...row, ...updated } : row));
        setSelected(updated);
        if (action === 'reject') { toast(`${selected.id} has been rejected`); setOpen(false); }
        else { toast(`${selected.id} → ${d.stage}`); }
        if (d.stage === 'Approved') setOpen(false);
      }
    } catch(e) { toast('Action failed — please retry', 'error'); }
    setActioning(false);
  };

  const stages = [
    { k:'all',       l:'All' },
    { k:'submitted', l:'Submitted' },
    { k:'doc',       l:'Doc Verification' },
    { k:'field',     l:'Field Verification' },
    { k:'legal',     l:'Legal Review' },
    { k:'senior',    l:'Senior Review' },
    { k:'approved',  l:'Approved' },
    { k:'rejected',  l:'Rejected' },
  ].map(s => ({ ...s, n: s.k === 'all' ? rows.length : rows.filter(r => r.stage === s.k).length }));

  const filtered = rows.filter(r => {
    let matchStage;
    if (filter === 'sla') matchStage = (r.days||0) > 14 && r.stage !== 'approved' && r.stage !== 'rejected';
    else matchStage = filter === 'all' || r.stage === filter;
    const q = search.toLowerCase();
    const matchSearch = !q || r.id?.toLowerCase().includes(q) || r.uid?.toLowerCase().includes(q) || r.owner?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q);
    return matchStage && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const timeline = selected ? buildTimeline(selected.rawStage) : [];

  return (
    <PortalFrame portal="officer" activeKey="mutations" crumbs={['Workload','Mutation Queue']}>
      <Toasts/>
      <PageHeader
        eyebrow="Verification workflow"
        title={<>Mutation <span className="display-italic">queue</span></>}
        subtitle="Track and process ownership transfer requests through the 7-stage workflow."
        action={
          <div className="flex gap-2.5">
            <div className="relative">
              <input className="input-field pl-9 text-[13px]" placeholder="Search ID, UID, owner…"
                     value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{width:220}}/>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
              {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900"><Icon name="X" size={12}/></button>}
            </div>
            <button onClick={() => {
              window.downloadCSV('mutations.csv', filtered.map(r=>({id:r.id,uid:r.uid,owner:r.owner,to:r.to,stage:r.rawStage,days:r.days,value:r.value,priority:r.priority})));
              toast(`Exported ${filtered.length} mutations`);
            }} className="btn"><Icon name="Download" size={14}/> Export</button>
            <button onClick={() => toast('Select rows using checkboxes to bulk advance or reject', 'info')} className="btn btn-primary">
              <Icon name="Zap" size={14}/> Bulk action
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        {/* KPI strip — survey parcels */}
        {(() => {
          const parseCorners = pts => pts.trim().split(/\s+/).map(p => p.split(',').map(Number));
          const LOTS = [
            { id:'LOT 01', pts:'18,22  258,8   252,168  14,178' },
            { id:'LOT 02', pts:'10,16  242,8   268,174  36,178' },
            { id:'LOT 03', pts:'14,8   256,24  248,168  8,162'  },
            { id:'LOT 04', pts:'32,20  260,10  272,174  6,166'  },
          ];
          return (
            <div className="panel overflow-hidden">
              <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0" style={{borderColor:'var(--line)'}}>
                {kpis.map((k, i) => {
                  const isActive  = filter === k.filterKey;
                  const isUrgent  = k.c === '#b53224' && Number(k.v) > 0;
                  const clickable = !!k.filterKey;
                  const lot       = LOTS[i];
                  const corners   = parseCorners(lot.pts);
                  const fill      = isActive ? `${k.c}22` : `${k.c}0d`;
                  const sw        = isActive ? 2.2 : 1.5;
                  const pinFill   = isActive ? k.c : '#f4f1e6';
                  const pinStroke = k.c;

                  return (
                    <div key={i}
                         onClick={() => clickable && setFilter(k.filterKey)}
                         className="p-3 transition-colors"
                         style={{cursor: clickable ? 'pointer' : 'default', background: isActive ? `${k.c}06` : 'transparent'}}>
                      <svg viewBox="0 0 280 196" style={{display:'block', width:'100%'}}>
                        <defs>
                          <pattern id={`dots-${i}`} width="22" height="22" patternUnits="userSpaceOnUse">
                            <circle cx="0" cy="0" r="0.9" fill={k.c} opacity="0.22"/>
                          </pattern>
                          <clipPath id={`parcel-${i}`}>
                            <polygon points={lot.pts}/>
                          </clipPath>
                        </defs>

                        {/* Dot grid clipped to parcel */}
                        <rect width="280" height="196" fill={`url(#dots-${i})`} clipPath={`url(#parcel-${i})`}/>

                        {/* Parcel polygon */}
                        <polygon points={lot.pts} fill={fill} stroke={k.c} strokeWidth={sw} strokeLinejoin="round"/>

                        {/* Survey corner pins */}
                        {corners.map(([x, y], ci) => (
                          <g key={ci}>
                            <circle cx={x} cy={y} r={5}   fill={pinFill}   stroke={pinStroke} strokeWidth="1.5"/>
                            <circle cx={x} cy={y} r={1.8} fill={pinStroke}/>
                          </g>
                        ))}

                        {/* Lot ID */}
                        <text x="26" y="40"
                              fontFamily="'JetBrains Mono', monospace"
                              fontSize="9.5" fill={k.c} opacity="0.85" letterSpacing="2.5">
                          {lot.id}
                        </text>

                        {/* Number */}
                        <text x="24" y="122"
                              fontFamily="'Instrument Serif', Georgia, serif"
                              fontSize="78" fill="#0e1812">
                          {k.v}
                        </text>

                        {/* URGENT block */}
                        {isUrgent && (
                          <g>
                            <rect x="24" y="128" width="64" height="18" rx="3" fill="#b53224"/>
                            <text x="56" y="141"
                                  fontFamily="'JetBrains Mono', monospace"
                                  fontSize="8.5" fill="white" textAnchor="middle"
                                  fontWeight="bold" letterSpacing="2">URGENT</text>
                          </g>
                        )}

                        {/* Metric label */}
                        <text x="24" y={isUrgent ? 162 : 144}
                              fontFamily="Inter, system-ui, sans-serif"
                              fontSize="9.5" fill="#0e1812" fontWeight="700" letterSpacing="1.8">
                          {k.l.toUpperCase()}
                        </text>

                        {/* Sub text */}
                        <text x="24" y={isUrgent ? 176 : 158}
                              fontFamily="Inter, system-ui, sans-serif"
                              fontSize="9" fill="#8a8f82">
                          {k.s}
                        </text>

                        {/* Area annotation — bottom-right corner */}
                        <text x="254" y="186"
                              fontFamily="'JetBrains Mono', monospace"
                              fontSize="7.5" fill={k.c} opacity="0.5"
                              textAnchor="end" letterSpacing="0.5">
                          {['~0.24 ha', '~0.31 ha', '~0.18 ha', '~0.28 ha'][i]}
                        </text>
                      </svg>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Stage pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {stages.map(s=>(
            <button key={s.k} onClick={()=>{ setFilter(s.k); setPage(1); }}
              className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap inline-flex items-center gap-2"
              style={filter===s.k
                ? {background:'var(--ink)', color:'#fbf9f0', border:'1px solid var(--ink)'}
                : {background:'var(--surface)', color:'var(--ink-2)', border:'1px solid var(--line-2)'}}>
              {s.l}
              <span className="font-mono text-[10.5px]" style={{opacity:.7}}>{s.n}</span>
            </button>
          ))}
          {filter === 'sla' && (
            <button onClick={()=>setFilter('all')}
              className="px-3.5 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap inline-flex items-center gap-2"
              style={{background:'var(--red)', color:'#fff', border:'1px solid var(--red)'}}>
              SLA Breaches <Icon name="X" size={12}/>
            </button>
          )}
        </div>

        {/* Table + slide-over */}
        <div className="relative">
          <div className="panel overflow-hidden">
            <table className="tl-table">
              <thead>
                <tr>
                  <th style={{width:40}}>#</th>
                  <th>Mutation ID</th>
                  <th>Property UID</th>
                  <th>Transferor</th>
                  <th>Current stage</th>
                  <th>Filed</th>
                  <th>Days</th>
                  <th>Value</th>
                  <th>Priority</th>
                  <th style={{width:60}}></th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={10} className="text-center text-ink-500 py-8">Loading…</td></tr>}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={10} className="text-center text-ink-500 py-8">
                    {search ? `No mutations match "${search}"` : 'No mutations in this stage.'}
                  </td></tr>
                )}
                {paginated.map(r=>(
                  <tr key={r.mutId} style={selected?.mutId===r.mutId?{background:'var(--leaf-50)'}:{}}
                      className="cursor-pointer hover:bg-[var(--surface-warm)]" onClick={()=>openRow(r)}>
                    <td className="text-ink-500 font-mono text-[12px]">{String(r.n).padStart(2,'0')}</td>
                    <td><span className="font-mono text-[13px] text-ink-900 underline underline-offset-2">{r.id}</span></td>
                    <td className="font-mono text-[12.5px] text-ink-500">{r.uid}</td>
                    <td className="text-ink-900 font-medium">{r.owner}</td>
                    <td><StageBadge stage={r.stage}/></td>
                    <td className="font-mono text-[12.5px] text-ink-700">{r.filed}</td>
                    <td className={`font-mono text-[12.5px] font-semibold ${r.days>14?'text-rose-600':r.days>7?'text-amber-600':'text-ink-700'}`}>{r.days}d</td>
                    <td className="font-mono text-[12.5px] text-ink-900">{r.value}</td>
                    <td onClick={e=>e.stopPropagation()}><StatusBadge status={r.priority}/></td>
                    <td className="text-right" onClick={e=>e.stopPropagation()}>
                      <button onClick={()=>openRow(r)} className="p-1.5 text-ink-500 hover:text-ink-900 rounded"><Icon name="Eye" size={14}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-6 py-3 border-t" style={{borderColor:'var(--line)'}}>
              <div className="text-[12px] text-ink-500">
                Showing <span className="text-ink-900 font-mono">{filtered.length ? (page-1)*PAGE_SIZE+1 : 0}–{Math.min(page*PAGE_SIZE, filtered.length)}</span> of <span className="text-ink-900 font-mono">{filtered.length}</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn text-[12px] px-2.5" style={page===1?{opacity:.4}:{}}><Icon name="ChevronLeft" size={14}/></button>
                {Array.from({length:totalPages},(_,i)=>i+1)
                  .filter(n=>n===1||n===totalPages||Math.abs(n-page)<=1)
                  .map((n,i,arr)=>(
                    <React.Fragment key={n}>
                      {i>0 && arr[i-1]!==n-1 && <span className="text-ink-400 px-1">…</span>}
                      <button onClick={()=>setPage(n)} className="text-[12.5px] font-mono w-8 h-8 rounded-full"
                              style={n===page?{background:'var(--ink)', color:'#fbf9f0'}:{color:'var(--ink-2)'}}>{n}</button>
                    </React.Fragment>
                  ))}
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="btn text-[12px] px-2.5" style={page===totalPages?{opacity:.4}:{}}><Icon name="ChevronRight" size={14}/></button>
              </div>
            </div>
          </div>

          {/* Slide-over panel */}
          {open && selected && (
            <>
              <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.25)'}} onClick={()=>setOpen(false)}/>
              <div className="absolute right-0 top-0 bottom-0 w-[480px] flex flex-col overflow-hidden"
                   style={{background:'var(--surface)', borderLeft:'1px solid var(--line)', boxShadow:'-30px 0 60px -20px rgba(14,24,18,0.25)'}}>

                {/* Header aerial */}
                <div className="relative h-[160px] shrink-0">
                  <Aerial variant={1} parcel={true} className="absolute inset-0"/>
                  <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.50)'}}/>
                  <div className="absolute top-4 left-5 right-5 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full" style={{background:'rgba(255,255,255,0.95)'}}>
                      <span className="font-mono text-[11px] text-ink-900">{selected.id}</span>
                      <StageBadge stage={selected.stage}/>
                    </div>
                    <button onClick={()=>setOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center"
                            style={{background:'rgba(255,255,255,0.95)', color:'#0e1812'}}>
                      <Icon name="X" size={14}/>
                    </button>
                  </div>
                  <div className="absolute bottom-4 left-5 right-5">
                    <div className="display text-[22px] text-white leading-tight truncate">{selected.address || selected.uid}</div>
                    <div className="text-[12px] text-white/85 mt-1 font-mono">{selected.uid} · {selected.value}</div>
                  </div>
                </div>

                <div className="flex-1 overflow-auto px-5 py-5 space-y-5">
                  {/* Parties */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Transferor</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-medium">{selected.owner}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Transferee</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-medium">{selected.to || '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Estimated value</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-mono">{selected.value}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Filed</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-mono">{selected.filed}</div>
                      <div className={`text-[11px] mt-0.5 font-medium ${selected.days>14?'text-rose-600':selected.days>7?'text-amber-600':'text-ink-500'}`}>
                        {selected.days} days pending {selected.days>14?'⚠ SLA breach':''}
                      </div>
                    </div>
                  </div>

                  {/* Documents — real data from API */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-[10.5px] uppercase tracking-wider text-ink-500">
                        Documents ({(selected.documents || []).length})
                      </div>
                      {(selected.documents || []).length > 0 && (
                        <button onClick={() => toast('Packaging all documents for download…')}
                                className="text-[11.5px] text-ink-900 underline underline-offset-2">
                          Download all
                        </button>
                      )}
                    </div>
                    {(selected.documents || []).length === 0 ? (
                      <div className="text-[12.5px] text-ink-400 text-center py-4 rounded-xl"
                           style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                        No documents uploaded for this mutation yet.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {(selected.documents || []).map((d, i) => (
                          <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl"
                               style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                            <div className="w-8 h-9 rounded-md flex items-center justify-center"
                                 style={{background:'var(--ink)', color:'#fbf9f0'}}>
                              <Icon name="FileText" size={13}/>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12.5px] text-ink-900 font-medium truncate">{d.name}</div>
                              <div className="text-[10.5px] text-ink-500 font-mono">{d.type} · {d.size ? (d.size / 1024).toFixed(0) + ' KB' : '—'}</div>
                            </div>
                            <StatusBadge status={d.status === 'Verified' ? 'verified' : 'pending'}/>
                            <button onClick={() => toast(`Downloading "${d.name}"…`)}
                                    className="text-ink-400 hover:text-ink-900 p-1">
                              <Icon name="Download" size={13}/>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Workflow timeline — dynamic from actual stage */}
                  <div>
                    <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-2">Workflow timeline</div>
                    <div className="relative">
                      <div className="absolute left-[11px] top-2 bottom-2 w-px" style={{background:'var(--line-2)'}}/>
                      <div className="space-y-3">
                        {timeline.map((st,i)=>(
                          <div key={i} className="relative flex gap-3 items-start">
                            <div className="w-6 h-6 rounded-full flex items-center justify-center relative z-10 shrink-0"
                                 style={st.done   ? {background:'#22a559', color:'#fff'}
                                      : st.active ? {background:'var(--ink)', color:'#fbf9f0', boxShadow:'0 0 0 3px rgba(14,24,18,0.10)'}
                                      : st.rejected? {background:'var(--red)', color:'#fff'}
                                      :              {background:'#fff', color:'var(--mute)', border:'1px solid var(--line-2)'}}>
                              {st.done ? <Icon name="Check" size={11}/> :
                               st.rejected ? <Icon name="X" size={11}/> :
                               <span className="font-mono text-[10px]">{i+1}</span>}
                            </div>
                            <div className="flex-1 pt-0.5">
                              <div className={`text-[12.5px] ${st.active?'text-ink-900 font-semibold':st.done?'text-ink-700':'text-ink-400'}`}>{st.label}</div>
                              <div className="text-[10.5px] text-ink-500 mt-0.5 font-mono">{st.when}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Officer note — editable */}
                  <div className="p-3 rounded-xl" style={{background:'var(--leaf-50)', border:'1px solid #cae6d2'}}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-900">
                        <Icon name="MessageSquare" size={12}/> Officer note
                      </div>
                      {!editNote ? (
                        <button onClick={()=>setEditNote(true)} className="text-[11px] text-ink-700 underline underline-offset-2">Edit</button>
                      ) : (
                        <div className="flex gap-2">
                          <button onClick={()=>setEditNote(false)} className="text-[11px] text-ink-500">Cancel</button>
                          <button onClick={()=>{ setEditNote(false); toast('Note saved'); }} className="text-[11px] text-ink-900 font-semibold">Save</button>
                        </div>
                      )}
                    </div>
                    {editNote ? (
                      <textarea value={note} onChange={e=>setNote(e.target.value)}
                        placeholder="Add field observations, boundary notes, document remarks…"
                        className="w-full text-[12px] text-ink-700 leading-relaxed bg-transparent resize-none outline-none"
                        style={{minHeight:72}} autoFocus/>
                    ) : (
                      <div className="text-[12px] text-ink-700 leading-relaxed cursor-text" onClick={()=>setEditNote(true)}>
                        {note || <span className="text-ink-400 italic">No note yet — click Edit to add one.</span>}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions footer */}
                <div className="px-5 py-4 border-t flex gap-3" style={{borderColor:'var(--line)', background:'var(--surface-warm)'}}>
                  {selected.stage !== 'approved' && selected.stage !== 'rejected' ? (
                    <>
                      <button onClick={()=>doAction('reject')} disabled={actioning}
                              className="btn btn-danger flex-1 justify-center">
                        <Icon name="X" size={14}/> {actioning ? '…' : 'Reject'}
                      </button>
                      <button onClick={()=>doAction('advance')} disabled={actioning}
                              className="btn btn-primary flex-1 justify-center">
                        <Icon name="Check" size={14}/> {actioning ? '…' : 'Advance stage'}
                      </button>
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center gap-2 text-[13px] text-ink-500 py-1">
                      <StageBadge stage={selected.stage}/>
                      <span>— no further action required</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PortalFrame>
  );
}

window.OfficerMutationQueue = OfficerMutationQueue;
