import React from 'react';
import { useNavigate } from 'react-router-dom';

const TYPE_COLORS = {
  Ownership: { bg:'#dde9fb', fg:'#1f4d99', dot:'#2b6dd0' },
  Boundary:  { bg:'#fbeed0', fg:'#a85a0c', dot:'#c97a14' },
  Tax:       { bg:'#fae0db', fg:'#b53224', dot:'#b53224' },
};

const STATUS_MAP = {
  open:        { label:'Open',        bg:'#efece0', fg:'#5a665b', dot:'#8a8f82' },
  in_progress: { label:'In Progress', bg:'#dde9fb', fg:'#1f4d99', dot:'#2b6dd0' },
  resolved:    { label:'Resolved',    bg:'#dbf0e2', fg:'#0f3b22', dot:'#22a559' },
};

function TypeBadge({ type }) {
  const c = TYPE_COLORS[type] || { bg:'#efece0', fg:'#5a665b', dot:'#8a8f82' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{color:c.fg, background:c.bg}}>
      <span className="dot" style={{background:c.dot}}/>{type}
    </span>
  );
}

function DisputeStatusBadge({ status }) {
  const s = STATUS_MAP[status] || { label: status, bg:'#efece0', fg:'#5a665b', dot:'#8a8f82' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{color:s.fg, background:s.bg}}>
      <span className="dot" style={{background:s.dot}}/>{s.label}
    </span>
  );
}

function OfficerDisputes() {
  const navigate  = useNavigate();
  const { toast, Toasts } = window.useToast();
  const [rows, setRows]       = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter]   = React.useState('all');
  const [typeFilter, setTypeFilter] = React.useState('all');
  const [search, setSearch]   = React.useState('');
  const [open, setOpen]       = React.useState(false);
  const [selected, setSelected] = React.useState(null);
  const [updating, setUpdating] = React.useState(false);
  const [page, setPage]       = React.useState(1);
  const PAGE_SIZE = 10;

  React.useEffect(() => {
    setLoading(true);
    window.apiFetch('/api/officer/disputes')
      .then(r => r.json())
      .then(d => { setRows(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const updateStatus = async (id, status) => {
    setUpdating(true);
    try {
      const r = await window.apiFetch(`/api/officer/disputes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const d = await r.json();
      if (d.success) {
        const rawStatus = d.status;
        const newKey    = rawStatus.toLowerCase().replace(' ', '_');
        setRows(prev => prev.map(row => row.id === id ? { ...row, rawStatus, status: newKey } : row));
        setSelected(prev => prev?.id === id ? { ...prev, rawStatus, status: newKey } : prev);
        toast(`Dispute updated to ${rawStatus}`);
        if (rawStatus === 'Resolved') setOpen(false);
      }
    } catch { toast('Update failed', 'error'); }
    setUpdating(false);
  };

  const statusTabs = [
    { k:'all',        l:'All' },
    { k:'open',       l:'Open' },
    { k:'in_progress',l:'In Progress' },
    { k:'resolved',   l:'Resolved' },
  ].map(t => ({ ...t, n: t.k === 'all' ? rows.length : rows.filter(r => r.status === t.k).length }));

  const filtered = rows.filter(r => {
    const matchStatus = filter === 'all' || r.status === filter;
    const matchType   = typeFilter === 'all' || r.type === typeFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || r.dispId?.toLowerCase().includes(q) || r.uid?.toLowerCase().includes(q) || r.filer?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q);
    return matchStatus && matchType && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  const kpis = [
    { l:'Total disputes',  v: rows.length,                                      c:'#2b6dd0', i:'Scale' },
    { l:'Open',            v: rows.filter(r=>r.status==='open').length,         c:'#c97a14', i:'AlertCircle' },
    { l:'In progress',     v: rows.filter(r=>r.status==='in_progress').length,  c:'#2b6dd0', i:'Clock' },
    { l:'Resolved',        v: rows.filter(r=>r.status==='resolved').length,     c:'#22a559', i:'CheckCircle2' },
  ];

  return (
    <PortalFrame portal="officer" activeKey="disputes" crumbs={['Workload','Disputes']}>
      <Toasts/>
      <PageHeader
        eyebrow="Dispute management"
        title={<>Dispute <span className="display-italic">queue</span></>}
        subtitle="Review and resolve ownership, boundary, and tax disputes filed by citizens."
        action={
          <div className="flex gap-2.5">
            <div className="relative">
              <input className="input-field pl-9 text-[13px]" placeholder="Search ID, UID, filer…"
                     value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} style={{width:220}}/>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
              {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900"><Icon name="X" size={12}/></button>}
            </div>
            <button onClick={() => { window.downloadCSV('disputes.csv', filtered.map(r=>({id:r.dispId,uid:r.uid,type:r.type,filer:r.filer,status:r.rawStatus,filed:r.filed,days:r.days}))); toast(`Exported ${filtered.length} disputes`); }}
                    className="btn"><Icon name="Download" size={14}/> Export</button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        {/* KPI row */}
        <div className="grid grid-cols-4 gap-4">
          {kpis.map((k,i) => (
            <div key={i} className="card p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{background:`${k.c}1f`, color:k.c}}>
                <Icon name={k.i} size={18}/>
              </div>
              <div>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{k.l}</div>
                <div className="display text-[28px] text-ink-900 leading-tight">{k.v}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status tabs */}
          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            {statusTabs.map(t => (
              <button key={t.k} onClick={() => { setFilter(t.k); setPage(1); }}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium inline-flex items-center gap-2"
                style={filter===t.k ? {background:'var(--ink)', color:'#fbf9f0'} : {color:'var(--ink-2)'}}>
                {t.l} <span className="font-mono text-[10.5px]" style={{opacity:.7}}>{t.n}</span>
              </button>
            ))}
          </div>
          {/* Type filter */}
          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            {['all','Ownership','Boundary','Tax'].map(t => (
              <button key={t} onClick={() => { setTypeFilter(t); setPage(1); }}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
                style={typeFilter===t ? {background:'var(--ink)', color:'#fbf9f0'} : {color:'var(--ink-2)'}}>
                {t === 'all' ? 'All types' : t}
              </button>
            ))}
          </div>
        </div>

        {/* Table + slide-over */}
        <div className="relative">
          <div className="panel overflow-hidden">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Dispute ID</th>
                  <th>Property</th>
                  <th>Filed by</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Filed</th>
                  <th>Days open</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={8} className="text-center text-ink-500 py-8">Loading…</td></tr>}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={8} className="text-center text-ink-500 py-8">
                    {search ? `No disputes match "${search}"` : 'No disputes in this filter.'}
                  </td></tr>
                )}
                {paginated.map(r => (
                  <tr key={r.id} className="cursor-pointer"
                      style={selected?.id===r.id ? {background:'var(--leaf-50)'} : {}}
                      onClick={() => { setSelected(r); setOpen(true); }}>
                    <td className="font-mono text-[12.5px] text-ink-900">{r.dispId}</td>
                    <td>
                      <div className="text-[13px] font-medium text-ink-900 truncate max-w-[160px]">{r.address}</div>
                      <div className="font-mono text-[10.5px] text-ink-500">{r.uid}</div>
                    </td>
                    <td className="text-ink-700">{r.filer}</td>
                    <td><TypeBadge type={r.type}/></td>
                    <td><DisputeStatusBadge status={r.status}/></td>
                    <td className="font-mono text-[12.5px] text-ink-700">{r.filed}</td>
                    <td className={`font-mono text-[12.5px] font-semibold ${r.days>30?'text-rose-600':r.days>14?'text-amber-600':'text-ink-700'}`}>{r.days}d</td>
                    <td className="text-right">
                      <button onClick={e=>{e.stopPropagation(); setSelected(r); setOpen(true);}} className="p-1.5 text-ink-500 hover:text-ink-900 rounded">
                        <Icon name="Eye" size={14}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-3 border-t" style={{borderColor:'var(--line)'}}>
              <div className="text-[12px] text-ink-500">
                Showing <span className="text-ink-900 font-mono">{filtered.length ? (page-1)*PAGE_SIZE+1 : 0}–{Math.min(page*PAGE_SIZE, filtered.length)}</span> of <span className="text-ink-900 font-mono">{filtered.length}</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn text-[12px] px-2.5" style={page===1?{opacity:.4}:{}}><Icon name="ChevronLeft" size={14}/></button>
                {Array.from({length:totalPages},(_,i)=>i+1).filter(n=>n===1||n===totalPages||Math.abs(n-page)<=1).map((n,i,arr)=>(
                  <React.Fragment key={n}>
                    {i>0&&arr[i-1]!==n-1&&<span className="text-ink-400 px-1">…</span>}
                    <button onClick={()=>setPage(n)} className="text-[12.5px] font-mono w-8 h-8 rounded-full"
                            style={n===page?{background:'var(--ink)',color:'#fbf9f0'}:{color:'var(--ink-2)'}}>{n}</button>
                  </React.Fragment>
                ))}
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="btn text-[12px] px-2.5" style={page===totalPages?{opacity:.4}:{}}><Icon name="ChevronRight" size={14}/></button>
              </div>
            </div>
          </div>

          {/* Slide-over */}
          {open && selected && (
            <>
              <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.25)'}} onClick={()=>setOpen(false)}/>
              <div className="absolute right-0 top-0 bottom-0 w-[460px] flex flex-col overflow-hidden"
                   style={{background:'var(--surface)', borderLeft:'1px solid var(--line)', boxShadow:'-30px 0 60px -20px rgba(14,24,18,0.25)'}}>

                {/* Header */}
                <div className="px-5 py-4 border-b flex items-center justify-between" style={{borderColor:'var(--line)'}}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--surface-warm)', color:'var(--ink)'}}>
                      <Icon name="Scale" size={16}/>
                    </div>
                    <div>
                      <div className="font-mono text-[13px] font-semibold text-ink-900">{selected.dispId}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <TypeBadge type={selected.type}/>
                        <DisputeStatusBadge status={selected.status}/>
                      </div>
                    </div>
                  </div>
                  <button onClick={()=>setOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center"
                          style={{border:'1px solid var(--line-2)', color:'var(--ink)'}}>
                    <Icon name="X" size={14}/>
                  </button>
                </div>

                <div className="flex-1 overflow-auto px-5 py-5 space-y-5">
                  {/* Property */}
                  <div className="p-4 rounded-2xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-2">Property</div>
                    <div className="text-[14px] font-semibold text-ink-900">{selected.address}</div>
                    <div className="font-mono text-[11.5px] text-ink-500 mt-0.5">{selected.uid}</div>
                  </div>

                  {/* Meta grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Filed by</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-medium">{selected.filer}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Filed on</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-mono">{selected.filed}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Days open</div>
                      <div className={`text-[13px] mt-1 font-mono font-semibold ${selected.days>30?'text-rose-600':selected.days>14?'text-amber-600':'text-ink-700'}`}>
                        {selected.days}d {selected.days>30?'⚠ overdue':''}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Dispute type</div>
                      <div className="mt-1"><TypeBadge type={selected.type}/></div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-2">Description</div>
                    <div className="text-[13px] text-ink-700 leading-relaxed p-3 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                      {selected.description}
                    </div>
                  </div>

                  {/* Status update */}
                  {selected.status !== 'resolved' && (
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-2">Update status</div>
                      <div className="grid grid-cols-3 gap-2">
                        {['Open','In Progress','Resolved'].map(s => {
                          const key = s.toLowerCase().replace(' ','_');
                          const isActive = selected.status === key;
                          return (
                            <button key={s} onClick={() => updateStatus(selected.id, s)} disabled={updating || isActive}
                                    className="btn text-[12.5px] justify-center"
                                    style={isActive ? {background:'var(--ink)', color:'#fbf9f0', opacity:1} : updating ? {opacity:.5} : {}}>
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selected.status === 'resolved' && (
                    <div className="flex items-center gap-3 p-4 rounded-2xl" style={{background:'var(--leaf-soft)', border:'1px solid #bee0c8'}}>
                      <Icon name="CheckCircle2" size={18} style={{color:'#22a559'}}/>
                      <div>
                        <div className="text-[13px] font-semibold text-ink-900">Dispute resolved</div>
                        <div className="text-[11.5px] text-ink-700 mt-0.5">This dispute has been closed. No further action required.</div>
                      </div>
                    </div>
                  )}

                  {/* View property button */}
                  <button onClick={() => { setOpen(false); navigate('/officer/mutations'); }}
                          className="btn w-full justify-center text-[13px]">
                    <Icon name="GitPullRequest" size={14}/> Check related mutations
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </PortalFrame>
  );
}

window.OfficerDisputes = OfficerDisputes;
