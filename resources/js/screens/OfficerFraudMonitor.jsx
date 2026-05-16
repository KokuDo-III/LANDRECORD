import React from 'react';
import { useNavigate } from 'react-router-dom';

const SEV_MAP = {
  high:   { bg:'#fae0db', fg:'#b53224', dot:'#b53224', label:'High' },
  medium: { bg:'#fbeed0', fg:'#a85a0c', dot:'#c97a14', label:'Medium' },
  low:    { bg:'#efece0', fg:'#5a665b', dot:'#8a8f82', label:'Low' },
};

const TYPE_COLORS = {
  'Stale Mutation':   '#2b6dd0',
  'Priority Flag':    '#c97a14',
  'Rapid Transfer':   '#b53224',
  'Dispute Conflict': '#7a55d6',
};

function SevBadge({ sev }) {
  const s = SEV_MAP[sev] || SEV_MAP.low;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{color:s.fg, background:s.bg}}>
      <span className="dot" style={{background:s.dot}}/>{s.label}
    </span>
  );
}

function TypeBadge({ type }) {
  const c = TYPE_COLORS[type] || '#8a8f82';
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
          style={{color:c, background:`${c}18`}}>
      <span className="dot" style={{background:c}}/>{type}
    </span>
  );
}

function OfficerFraudMonitor() {
  const navigate = useNavigate();
  const { toast, Toasts } = window.useToast();
  const [data, setData]         = React.useState(null);
  const [loading, setLoading]   = React.useState(true);
  const [dismissed, setDismissed] = React.useState(new Set());
  const [selected, setSelected] = React.useState(null);
  const [open, setOpen]         = React.useState(false);
  const [sevFilter, setSevFilter] = React.useState('all');
  const [typeFilter, setTypeFilter] = React.useState('all');
  const [search, setSearch]     = React.useState('');
  const [page, setPage]         = React.useState(1);
  const PAGE_SIZE = 10;

  const load = () => {
    setLoading(true);
    window.apiFetch('/api/officer/fraud')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  React.useEffect(load, []);

  const dismiss = async (flag) => {
    try {
      await window.apiFetch(`/api/officer/fraud/${flag.id}/dismiss`, { method: 'PATCH' });
      setDismissed(prev => new Set([...prev, flag.id]));
      toast(`Flag ${flag.id} dismissed`);
      setOpen(false);
    } catch { toast('Failed to dismiss', 'error'); }
  };

  const allFlags = (data?.flags || []).filter(f => !dismissed.has(f.id));
  const types    = [...new Set(allFlags.map(f => f.type))];

  const filtered = allFlags.filter(f => {
    const matchSev  = sevFilter === 'all' || f.sev === sevFilter;
    const matchType = typeFilter === 'all' || f.type === typeFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || f.uid?.toLowerCase().includes(q) || f.rule?.toLowerCase().includes(q) || f.owner?.toLowerCase().includes(q) || f.address?.toLowerCase().includes(q);
    return matchSev && matchType && matchSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  const stats = {
    total:  allFlags.length,
    high:   allFlags.filter(f=>f.sev==='high').length,
    medium: allFlags.filter(f=>f.sev==='medium').length,
    low:    allFlags.filter(f=>f.sev==='low').length,
  };

  return (
    <PortalFrame portal="officer" activeKey="fraud" crumbs={['Risk','Fraud Monitor']}>
      <Toasts/>
      <PageHeader
        eyebrow="Risk & anomaly detection"
        title={<>Fraud <span className="display-italic">monitor</span></>}
        subtitle="Auto-detected anomalies across mutations, transfers, and property records."
        action={
          <div className="flex gap-2.5">
            <div className="relative">
              <input className="input-field pl-9 text-[13px]" placeholder="Search UID, rule, owner…"
                     value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} style={{width:220}}/>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
              {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900"><Icon name="X" size={12}/></button>}
            </div>
            <button onClick={() => { window.downloadCSV('fraud_flags.csv', filtered.map(f=>({id:f.id,uid:f.uid,rule:f.rule,sev:f.sev,type:f.type,owner:f.owner,date:f.date}))); toast(`Exported ${filtered.length} flags`); }}
                    className="btn"><Icon name="Download" size={14}/> Export</button>
            <button onClick={load} className="btn"><Icon name="RefreshCw" size={14}/> Refresh</button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        {/* KPI row */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { l:'Total active flags', v: stats.total,  c:'#2b6dd0', i:'ShieldAlert',   k:'all' },
            { l:'High severity',      v: stats.high,   c:'#b53224', i:'AlertTriangle', k:'high' },
            { l:'Medium severity',    v: stats.medium, c:'#c97a14', i:'AlertCircle',   k:'medium' },
            { l:'Dismissed',          v: dismissed.size, c:'#22a559', i:'CheckCircle2', k:null },
          ].map((k,i) => (
            <div key={i} onClick={() => k.k && setSevFilter(s => s===k.k?'all':k.k)}
                 className="card p-4 flex items-center gap-4"
                 style={k.k?{cursor:'pointer'}:{}}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                   style={{background:`${k.c}1f`, color:k.c}}>
                <Icon name={k.i} size={18}/>
              </div>
              <div>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{k.l}</div>
                <div className="display text-[28px] text-ink-900 leading-tight">{loading?'…':k.v}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Severity */}
          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            {[['all','All'],['high','High'],['medium','Medium'],['low','Low']].map(([k,l]) => (
              <button key={k} onClick={()=>{setSevFilter(k);setPage(1);}}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
                style={sevFilter===k?{background:'var(--ink)',color:'#fbf9f0'}:{color:'var(--ink-2)'}}>
                {l} {k!=='all'&&<span className="font-mono text-[10.5px]" style={{opacity:.7}}>({allFlags.filter(f=>k==='all'||f.sev===k).length})</span>}
              </button>
            ))}
          </div>
          {/* Type */}
          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            <button onClick={()=>{setTypeFilter('all');setPage(1);}}
              className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
              style={typeFilter==='all'?{background:'var(--ink)',color:'#fbf9f0'}:{color:'var(--ink-2)'}}>All types</button>
            {types.map(t => (
              <button key={t} onClick={()=>{setTypeFilter(t);setPage(1);}}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap"
                style={typeFilter===t?{background:'var(--ink)',color:'#fbf9f0'}:{color:'var(--ink-2)'}}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Table + slide-over */}
        <div className="relative">
          <div className="panel overflow-hidden">
            {loading && <div className="text-center text-ink-500 py-12">Scanning for anomalies…</div>}
            {!loading && (
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>Flag ID</th>
                    <th>Property UID</th>
                    <th>Rule triggered</th>
                    <th>Type</th>
                    <th>Severity</th>
                    <th>Owner</th>
                    <th>Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr><td colSpan={8} className="text-center text-ink-500 py-8">
                      {search || sevFilter!=='all' || typeFilter!=='all'
                        ? 'No flags match your filters.' : '✓ No active fraud flags detected.'}
                    </td></tr>
                  )}
                  {paginated.map(f => (
                    <tr key={f.id} className="cursor-pointer"
                        style={selected?.id===f.id?{background:'var(--red-soft)'}:{}}
                        onClick={()=>{setSelected(f);setOpen(true);}}>
                      <td className="font-mono text-[11.5px] text-ink-900">{f.id}</td>
                      <td className="font-mono text-[12.5px] text-ink-500">{f.uid}</td>
                      <td className="text-ink-900 text-[13px]">{f.rule}</td>
                      <td><TypeBadge type={f.type}/></td>
                      <td><SevBadge sev={f.sev}/></td>
                      <td className="text-ink-700 text-[13px]">{f.owner}</td>
                      <td className="font-mono text-[12px] text-ink-500">{f.date}</td>
                      <td className="text-right">
                        <button onClick={e=>{e.stopPropagation();setSelected(f);setOpen(true);}}
                                className="p-1.5 text-ink-500 hover:text-ink-900 rounded">
                          <Icon name="Eye" size={14}/>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Pagination */}
            {!loading && filtered.length > PAGE_SIZE && (
              <div className="flex items-center justify-between px-6 py-3 border-t" style={{borderColor:'var(--line)'}}>
                <div className="text-[12px] text-ink-500">
                  Showing <span className="font-mono text-ink-900">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,filtered.length)}</span> of <span className="font-mono text-ink-900">{filtered.length}</span>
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
            )}
          </div>

          {/* Slide-over */}
          {open && selected && (
            <>
              <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.25)'}} onClick={()=>setOpen(false)}/>
              <div className="absolute right-0 top-0 bottom-0 w-[460px] flex flex-col overflow-hidden"
                   style={{background:'var(--surface)', borderLeft:'1px solid var(--line)', boxShadow:'-30px 0 60px -20px rgba(14,24,18,0.25)'}}>

                {/* Header */}
                <div className="px-5 py-4 border-b flex items-start justify-between" style={{borderColor:'var(--line)', background:'var(--red-soft)'}}>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon name="ShieldAlert" size={16} style={{color:'#b53224'}}/>
                      <span className="font-mono text-[12px] font-semibold text-ink-900">{selected.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <SevBadge sev={selected.sev}/>
                      <TypeBadge type={selected.type}/>
                    </div>
                  </div>
                  <button onClick={()=>setOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center mt-0.5"
                          style={{border:'1px solid var(--line-2)', background:'var(--surface)', color:'var(--ink)'}}>
                    <Icon name="X" size={14}/>
                  </button>
                </div>

                <div className="flex-1 overflow-auto px-5 py-5 space-y-5">
                  {/* Rule */}
                  <div className="p-4 rounded-2xl" style={{background:'var(--red-soft)', border:'1px solid #f5c4bd'}}>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-1.5">Rule triggered</div>
                    <div className="text-[14px] font-semibold text-ink-900">{selected.rule}</div>
                    <div className="text-[12.5px] text-ink-700 mt-2 leading-relaxed">{selected.detail}</div>
                  </div>

                  {/* Property */}
                  <div className="p-4 rounded-2xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-2">Property</div>
                    <div className="text-[14px] font-semibold text-ink-900">{selected.address}</div>
                    <div className="font-mono text-[11.5px] text-ink-500 mt-0.5">{selected.uid}</div>
                  </div>

                  {/* Meta */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Owner / Filer</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-medium">{selected.owner}</div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Detected on</div>
                      <div className="text-[13px] text-ink-900 mt-1 font-mono">{selected.date}</div>
                    </div>
                    {selected.days > 0 && (
                      <div>
                        <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Days pending</div>
                        <div className={`text-[13px] mt-1 font-mono font-semibold ${selected.days>30?'text-rose-600':'text-amber-600'}`}>
                          {selected.days}d
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2.5">
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Investigative actions</div>
                    {selected.mutId && (
                      <button onClick={()=>{setOpen(false); navigate('/officer/mutations');}}
                              className="btn w-full justify-start text-[13px]">
                        <Icon name="GitPullRequest" size={14}/> View related mutation
                      </button>
                    )}
                    <button onClick={()=>{setOpen(false); navigate('/officer/disputes');}}
                            className="btn w-full justify-start text-[13px]">
                      <Icon name="Scale" size={14}/> Check dispute records
                    </button>
                    <button onClick={()=>toast(`Escalation email sent to senior officer for ${selected.id}`)}
                            className="btn w-full justify-start text-[13px]">
                      <Icon name="ArrowUpRight" size={14}/> Escalate to senior officer
                    </button>
                  </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t flex gap-3" style={{borderColor:'var(--line)', background:'var(--surface-warm)'}}>
                  <button onClick={()=>dismiss(selected)} className="btn flex-1 justify-center text-[13px]">
                    <Icon name="EyeOff" size={14}/> Dismiss flag
                  </button>
                  <button onClick={()=>{toast(`Investigation opened for ${selected.id}`, 'info'); setOpen(false);}}
                          className="btn btn-danger flex-1 justify-center text-[13px]">
                    <Icon name="ShieldAlert" size={14}/> Open investigation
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

window.OfficerFraudMonitor = OfficerFraudMonitor;
