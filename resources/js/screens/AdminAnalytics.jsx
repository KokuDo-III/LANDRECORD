import React from 'react';
import { useNavigate } from 'react-router-dom';

function AdminAnalytics() {
  const navigate = useNavigate();
  const { toast, Toasts } = window.useToast();
  const [period, setPeriod] = React.useState('YTD');
  const [fraudSearch, setFraudSearch] = React.useState('');
  const { data, loading } = window.useApi(`/api/admin/analytics?period=${period}`, null);

  if (loading || !data || !data.kpis || data.kpis.length < 3) return (
    <PortalFrame portal="admin" activeKey="analytics" crumbs={['Overview','Deep Analytics']}>
      <div className="px-8 py-10 grid grid-cols-4 gap-5 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-40" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const fraud = (data.fraudFlags || []).filter(f =>
    !fraudSearch || f.uid?.toLowerCase().includes(fraudSearch.toLowerCase()) || f.rule?.toLowerCase().includes(fraudSearch.toLowerCase())
  );

  const stageCounts = data.stageCounts || {};
  const pipelineStages = [
    { l:'Pending Review',        key:'Pending Review',        c:'#8a8f82' },
    { l:'Doc Verification',      key:'Document Verification', c:'#2b6dd0' },
    { l:'Field Inspection',      key:'Field Inspection',      c:'#22a559' },
    { l:'Legal Review',          key:'Legal Review',          c:'#7a55d6' },
    { l:'Senior Review',         key:'Senior Review',         c:'#c97a14' },
    { l:'Approved',              key:'Approved',              c:'#0e1812' },
    { l:'Rejected',              key:'Rejected',              c:'#b53224' },
  ];
  const maxStageCount = Math.max(1, ...pipelineStages.map(s => stageCounts[s.key] || 0));

  const handleExport = () => {
    window.downloadCSV('analytics_report.csv', [
      ...data.kpis.map(k => ({ type:'KPI', label: k.label, value: k.value })),
      ...(data.fraudFlags||[]).map(f => ({ type:'FraudFlag', uid: f.uid, rule: f.rule, severity: f.sev, date: f.date })),
    ]);
    toast('Report exported as CSV');
  };

  return (
    <PortalFrame portal="admin" activeKey="analytics" crumbs={['Overview','Deep Analytics']}>
      <Toasts/>
      <PageHeader
        eyebrow="Live system telemetry"
        title={<>Deep <span className="display-italic">analytics</span></>}
        subtitle="System-wide governance metrics."
        action={
          <div className="flex gap-2.5 items-center">
            <div className="flex items-center gap-1 p-1 rounded-full relative" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
              {['7D','30D','QTD','YTD','ALL'].map(t=>(
                <button key={t} onClick={()=>setPeriod(t)}
                  className="px-2.5 py-1 rounded-full text-[12px] font-mono transition-colors"
                  style={period===t?{background:'var(--ink)', color:'#fbf9f0'}:{color:'var(--ink-2)'}}>{t}</button>
              ))}
              {loading && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 animate-pulse"/>}
            </div>
            <button onClick={() => toast('Custom date range picker — coming in v2.5', 'info')} className="btn">
              <Icon name="Calendar" size={14}/> Custom range
            </button>
            <button onClick={handleExport} className="btn btn-primary">
              <Icon name="Download" size={14}/> Export report
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-6">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
          {[
            { i:'Database',    c:'#2b6dd0', l:data.kpis[0].label, v:data.kpis[0].value, d:'+1.2% MoM',  up:true,  spark:[120,124,128,131,135,138,142] },
            { i:'IndianRupee', c:'#22a559', l:data.kpis[1].label, v:data.kpis[1].value, d:'+18.4% YoY', up:true,  spark:[40,52,58,62,68,74,84] },
            { i:'Clock',       c:'#c97a14', l:data.kpis[2].label, v:data.kpis[2].value, d:'-6.1% w/w',  up:false, spark:[180,170,165,158,150,144,143] },
            { i:'ShieldAlert', c:'#b53224', l:'Fraud flags',       v:(data.fraudFlags||[]).length, d:'+12 today', up:false, spark:[28,30,32,34,38,42,48] },
          ].map((k,i)=>(
            <div key={i} className="card overflow-hidden flex flex-col" style={{background:`linear-gradient(160deg, #fff 60%, ${k.c}0a 100%)`}}>
              {/* colored top bar */}
              <div style={{height:4, background:`linear-gradient(90deg, ${k.c}, ${k.c}66)`, borderRadius:'18px 18px 0 0'}}/>
              <div className="p-5 flex flex-col flex-1 gap-4">
                {/* icon + trend */}
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                       style={{background:`${k.c}15`, border:`1px solid ${k.c}22`, color:k.c}}>
                    <Icon name={k.i} size={20}/>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full"
                       style={{background: k.up ? '#dbf0e2' : '#fae0db', color: k.up ? '#0f5a2a' : '#8c1f10'}}>
                    <Icon name={k.up ? 'TrendingUp' : 'TrendingDown'} size={10}/>
                    {k.d}
                  </div>
                </div>
                {/* value + label */}
                <div>
                  <div className="display text-[44px] tracking-tight leading-none font-normal" style={{color:k.c}}>{k.v}</div>
                  <div className="text-[12.5px] font-semibold mt-2" style={{color:`${k.c}cc`}}>{k.l}</div>
                </div>
              </div>
              {/* full-width sparkline flush to bottom */}
              <div style={{marginTop:'auto', lineHeight:0}}>
                <Sparkline data={k.spark} color={k.c} width={320} height={44}/>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="panel p-7 lg:col-span-3">
            <div className="flex items-end justify-between mb-1">
              <div>
                <h3 className="display text-[22px] text-ink-900 leading-none">Revenue by zone</h3>
                <div className="text-[12.5px] text-ink-500 mt-2">Property tax collected · {period}</div>
              </div>
              <div className="flex items-center gap-3 text-[11.5px] text-ink-700">
                <span className="inline-flex items-center gap-1.5"><span className="dot" style={{background:'#22a559'}}/> Collected</span>
              </div>
            </div>
            <div className="mt-5">
              <BarChart accent="#22a559" data={
                Object.entries(data.zoneRevenue || {}).map(([zone, rev]) => ({
                  label: zone, label2: '₹' + (rev / 100000).toFixed(1) + ' L', value: rev / 100000
                }))
              }/>
            </div>
          </div>

          <div className="panel p-7 lg:col-span-2">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="display text-[22px] text-ink-900 leading-none">Property status</h3>
                <div className="text-[12.5px] text-ink-500 mt-2">Distribution across registered properties</div>
              </div>
            </div>
            {(() => {
              const ps = data.propertyStatus || {};
              const statusRows = [
                { key:'clear',            c:'#22a559', l:'Clear' },
                { key:'disputed',         c:'#c97a14', l:'Disputed' },
                { key:'mutation_pending', c:'#2b6dd0', l:'Mutation pending' },
              ];
              const segments = statusRows.map(s => ({ color: s.c, value: ps[s.key] || 0, label: s.l })).filter(s => s.value > 0);
              const total = segments.reduce((a, s) => a + s.value, 0) || 1;
              return (
                <>
                  <div className="flex flex-col items-center justify-center pt-5">
                    <Donut size={180} thickness={22} totalLabel="Properties" segments={segments.length ? segments : [{color:'#e5e7eb', value:1, label:'No data'}]}/>
                  </div>
                  <div className="mt-5 space-y-2.5">
                    {statusRows.map(s => {
                      const v = ps[s.key] || 0;
                      const pct = total > 0 ? ((v / total) * 100).toFixed(1) + '%' : '—';
                      return (
                        <div key={s.key} className="flex items-center gap-3">
                          <span className="dot" style={{background: s.c}}/>
                          <span className="text-[12.5px] text-ink-700 flex-1">{s.l}</span>
                          <span className="font-mono text-[12.5px] text-ink-900">{v.toLocaleString()}</span>
                          <span className="font-mono text-[11.5px] text-ink-500 w-12 text-right">{pct}</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="panel lg:col-span-3 overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'var(--red-soft)', color:'#b53224'}}>
                  <Icon name="ShieldAlert" size={17}/>
                </div>
                <div>
                  <h3 className="display text-[20px] text-ink-900 leading-none">Recent fraud flags</h3>
                  <div className="text-[11.5px] text-ink-500 mt-1">auto-detected anomalies</div>
                </div>
              </div>
              <div className="relative">
                <input className="input-field pl-8 text-[12px] py-1.5" placeholder="Search flags…"
                       value={fraudSearch} onChange={e=>setFraudSearch(e.target.value)} style={{width:180}}/>
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={12}/></span>
              </div>
            </div>
            <table className="tl-table">
              <thead><tr>
                <th>Property UID</th><th>Rule triggered</th><th>Severity</th><th>Date</th><th>Status</th><th></th>
              </tr></thead>
              <tbody>
                {fraud.length === 0 && <tr><td colSpan={6} className="text-center text-ink-500 py-6">No flags match your search.</td></tr>}
                {fraud.map((f,i)=>(
                  <tr key={i}>
                    <td className="font-mono text-[12.5px] text-ink-900">{f.uid}</td>
                    <td className="text-ink-900">{f.rule}</td>
                    <td><StatusBadge status={f.sev}/></td>
                    <td className="font-mono text-[12px] text-ink-700">{f.date}</td>
                    <td><StatusBadge status={f.status==='verified'?'verified':'pending'}/></td>
                    <td className="text-right">
                      <button onClick={() => toast(`Fraud flag ${f.uid} — investigation opened`, 'info')}
                              className="text-ink-500 hover:text-ink-900"><Icon name="ChevronRight" size={14}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel lg:col-span-2 p-6">
            <h3 className="display text-[20px] text-ink-900 leading-none">Mutation pipeline</h3>
            <div className="text-[11.5px] text-ink-500 mt-1.5 mb-5">Current load across 7 stages</div>
            <div className="space-y-4">
              {pipelineStages.map((s,i)=>{
                const n = stageCounts[s.key] || 0;
                const pct = Math.round((n / maxStageCount) * 100);
                return (
                  <div key={i} onClick={() => navigate('/officer/mutations')} style={{cursor:'pointer'}}>
                    <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                      <span className="text-ink-900 flex items-center gap-2"><span className="dot" style={{background:s.c}}/>{s.l}</span>
                      <span className="font-mono text-ink-900">{n}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{background:'var(--line)'}}>
                      <div className="h-full rounded-full" style={{width:`${pct}%`, background:s.c}}/>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}

window.AdminAnalytics = AdminAnalytics;
