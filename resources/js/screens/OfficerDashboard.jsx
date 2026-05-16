import React from 'react';
import { useNavigate } from 'react-router-dom';

const STAGE_COLORS = {
  'Pending Review':        '#8a8f82',
  'Document Verification': '#2b6dd0',
  'Field Inspection':      '#22a559',
  'Legal Review':          '#7a55d6',
  'Senior Review':         '#c97a14',
};

function OfficerDashboard() {
  const navigate = useNavigate();
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi('/api/officer/dashboard', null);

  if (loading || !data) return (
    <PortalFrame portal="officer" activeKey="dashboard" crumbs={['Officer','Dashboard']}>
      <div className="px-8 py-10 grid grid-cols-4 gap-5 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-32" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const { kpis, stageCounts, priorityQueue, recentResolved } = data;

  const kpiCfg = [
    { color:'#2b6dd0', icon:'GitPullRequest', label:'Open' },
    { color:'#b53224', icon:'AlertTriangle',  label:'Overdue', urgent: true },
    { color:'#22a559', icon:'CheckCircle2',   label:'Resolved' },
    { color:'#8a8f82', icon:'XCircle',        label:'Rejected' },
  ];

  const stageEntries = Object.entries(stageCounts || {});
  const maxStage = Math.max(...stageEntries.map(([,v]) => v), 1);

  const quickActions = [
    { icon:'GitPullRequest', label:'Open queue',      sub:'Review pending mutations',   color:'#2b6dd0', action:()=>navigate('/officer/mutations') },
    { icon:'AlertTriangle',  label:'SLA breaches',    sub:'Mutations past 14 days',     color:'#b53224', action:()=>navigate('/officer/mutations') },
    { icon:'Download',       label:'Export workload', sub:'Download current queue CSV', color:'#22a559', action:()=>{ window.downloadCSV('workload.csv', priorityQueue.map(m=>({id:m.id,uid:m.uid,stage:m.stage,days:m.days,priority:m.priority}))); toast('Workload exported'); } },
    { icon:'RefreshCw',      label:'Refresh data',    sub:'Reload dashboard stats',     color:'#8a8f82', action:()=>window.location.reload() },
  ];

  return (
    <PortalFrame portal="officer" activeKey="dashboard" crumbs={['Officer','Dashboard']}>
      <Toasts/>
      <PageHeader
        eyebrow="Officer overview"
        title={<>Workload <span className="display-italic">dashboard</span></>}
        subtitle="Your real-time queue status, SLA health, and priority mutations."
        action={
          <div className="flex gap-2.5">
            <button onClick={() => { window.downloadCSV('officer_dashboard.csv', priorityQueue.map(m=>({id:m.id,uid:m.uid,owner:m.owner,stage:m.stage,days:m.days,priority:m.priority}))); toast('Dashboard data exported'); }}
                    className="btn"><Icon name="Download" size={14}/> Export</button>
            <button onClick={() => navigate('/officer/mutations')} className="btn btn-primary">
              <Icon name="GitPullRequest" size={14}/> Open queue
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-6">

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {kpis.map((k, i) => {
            const cfg = kpiCfg[i] || kpiCfg[0];
            return (
              <div key={i} onClick={() => navigate('/officer/mutations')}
                   className="card cursor-pointer flex flex-col overflow-hidden group">
                <div className="h-1 rounded-t-[18px]" style={{background: cfg.color}}/>
                <div className="p-5 flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                         style={{background:`${cfg.color}18`, color: cfg.color}}>
                      <Icon name={cfg.icon} size={18}/>
                    </div>
                    {cfg.urgent && k.value > 0 && (
                      <span className="text-[10px] font-bold px-2 py-1 rounded-full"
                            style={{background:'var(--red-soft)', color:'var(--red)'}}>URGENT</span>
                    )}
                  </div>
                  <div>
                    <div className="display text-[40px] leading-none" style={{color: cfg.color}}>{k.value}</div>
                    <div className="text-[12.5px] text-ink-500 mt-1.5 font-medium">{k.label}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Priority queue */}
          <div className="panel lg:col-span-3 overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b" style={{borderColor:'var(--line)'}}>
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">Priority queue</h3>
                <div className="text-[12px] text-ink-400 mt-1.5">Mutations needing immediate attention</div>
              </div>
              <button onClick={() => navigate('/officer/mutations')} className="btn btn-ghost text-[12.5px]">
                View all <Icon name="ArrowUpRight" size={12}/>
              </button>
            </div>
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Mutation</th><th>Property</th><th>Owner</th><th>Stage</th><th>Days</th><th>Priority</th><th></th>
                </tr>
              </thead>
              <tbody>
                {priorityQueue.length === 0 && (
                  <tr><td colSpan={7}>
                    <div className="flex flex-col items-center py-10 gap-3">
                      <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{background:'var(--leaf-soft)'}}>
                        <Icon name="CheckCircle2" size={20} className="text-leaf-700"/>
                      </div>
                      <span className="text-[13px] text-ink-400">Queue is clear</span>
                    </div>
                  </td></tr>
                )}
                {priorityQueue.map((m, i) => (
                  <tr key={i} className="cursor-pointer" onClick={() => navigate('/officer/mutations')}>
                    <td className="font-mono text-[12.5px] font-semibold text-ink-900">{m.id}</td>
                    <td>
                      <div className="text-[13px] text-ink-900 font-medium truncate max-w-[140px]">{m.address}</div>
                      <div className="font-mono text-[10.5px] text-ink-400">{m.uid}</div>
                    </td>
                    <td className="text-[13px] text-ink-700">{m.owner}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{background:`${STAGE_COLORS[m.stage]||'#8a8f82'}18`, color:STAGE_COLORS[m.stage]||'#5a665b'}}>
                        <span className="dot" style={{background:STAGE_COLORS[m.stage]||'#8a8f82'}}/>
                        {m.stage}
                      </span>
                    </td>
                    <td>
                      <span className={`font-mono text-[12.5px] font-bold px-2 py-0.5 rounded-lg ${m.days>14?'text-rose-700':m.days>7?'text-amber-700':'text-ink-700'}`}
                            style={{background: m.days>14?'var(--red-soft)':m.days>7?'var(--amber-soft)':'var(--bg-2)'}}>
                        {m.days}d
                      </span>
                    </td>
                    <td><StatusBadge status={m.priority}/></td>
                    <td className="text-right">
                      <button className="p-1.5 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-ink-50 transition-colors">
                        <Icon name="ChevronRight" size={14}/>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Right column */}
          <div className="lg:col-span-2 space-y-5">

            {/* Stage breakdown */}
            <div className="panel p-6">
              <h3 className="display text-[18px] text-ink-900 leading-none mb-5">Open by stage</h3>
              {stageEntries.length === 0 && (
                <div className="text-[13px] text-ink-400 text-center py-4">No open mutations.</div>
              )}
              <div className="space-y-4">
                {stageEntries.map(([stage, count]) => (
                  <div key={stage} onClick={() => navigate('/officer/mutations')} className="cursor-pointer group">
                    <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                      <span className="text-ink-700 font-medium flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{background:STAGE_COLORS[stage]||'#8a8f82'}}/>
                        {stage}
                      </span>
                      <span className="font-mono font-bold text-ink-900">{count}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{background:'var(--line)'}}>
                      <div className="h-full rounded-full transition-all group-hover:opacity-80"
                           style={{width:`${Math.round((count/maxStage)*100)}%`,
                                   background:STAGE_COLORS[stage]||'#8a8f82'}}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recently resolved */}
            <div className="panel p-6">
              <h3 className="display text-[18px] text-ink-900 leading-none mb-5">Recently resolved</h3>
              {recentResolved.length === 0 && (
                <div className="text-[13px] text-ink-400 text-center py-4">Nothing resolved yet.</div>
              )}
              <div className="space-y-3">
                {recentResolved.map((m, i) => {
                  const approved = m.stage === 'Approved';
                  return (
                    <div key={i} className="flex items-start gap-3 p-2.5 rounded-xl transition-colors hover:bg-surface-warm"
                         style={{border:'1px solid var(--line)'}}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                           style={approved ? {background:'var(--leaf-soft)',color:'#22a559'} : {background:'var(--red-soft)',color:'var(--red)'}}>
                        <Icon name={approved?'CheckCircle2':'XCircle'} size={14}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] text-ink-900 font-semibold">{m.id}</div>
                        <div className="text-[11.5px] text-ink-400 mt-0.5 truncate">{m.owner} · <span className="font-mono">{m.uid}</span></div>
                        <div className="text-[10.5px] text-ink-300 mt-0.5">{m.updated}</div>
                      </div>
                      <StatusBadge status={approved?'approved':'rejected'}/>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickActions.map((q, i) => (
            <button key={i} onClick={q.action} className="card p-4 text-left flex flex-col gap-3 group overflow-hidden relative">
              <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-[18px] opacity-0 group-hover:opacity-100 transition-opacity"
                   style={{background: q.color}}/>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                   style={{background:`${q.color}18`, color: q.color}}>
                <Icon name={q.icon} size={18}/>
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-ink-900">{q.label}</div>
                <div className="text-[11.5px] text-ink-400 mt-0.5">{q.sub}</div>
              </div>
            </button>
          ))}
        </div>

      </div>
    </PortalFrame>
  );
}

window.OfficerDashboard = OfficerDashboard;
