import React from 'react';
import { useNavigate } from 'react-router-dom';

function StatCard({ icon, accent='#22a559', label, value, sub, trend, trendDir='up', spark }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="h-1 w-full rounded-t-[18px]" style={{background: accent}}/>
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
               style={{background:`${accent}18`, color: accent}}>
            <Icon name={icon} size={18}/>
          </div>
          {trend && (
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
                 style={{background: trendDir==='up' ? 'var(--leaf-soft)' : 'var(--red-soft)',
                         color: trendDir==='up' ? '#0f3b22' : '#b53224'}}>
              <Icon name={trendDir==='up'?'TrendingUp':'TrendingDown'} size={11}/>{trend}
            </div>
          )}
        </div>
        <div className="mt-4 display text-[40px] tracking-tight leading-none" style={{color: accent}}>{value}</div>
        <div className="text-[13.5px] text-ink-900 mt-2 font-semibold">{label}</div>
        {sub && <div className="text-[11.5px] text-ink-400 mt-0.5">{sub}</div>}
        {spark && <div className="mt-4 -mx-1"><Sparkline data={spark} color={accent} width={230} height={36}/></div>}
      </div>
    </div>
  );
}

function SectionHeader({ title, sub, action }) {
  return (
    <div className="flex items-end justify-between mb-5">
      <div>
        <h3 className="display text-[22px] text-ink-900 leading-none">{title}</h3>
        {sub && <div className="text-[12.5px] text-ink-400 mt-1.5">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

function CitizenDashboard() {
  const navigate = useNavigate();
  const { user } = window.useAuth ? window.useAuth() : { user: null };
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi('/api/citizen/dashboard', null);

  if (loading || !data) return (
    <PortalFrame portal="citizen" activeKey="dashboard" crumbs={['Home','Dashboard']}>
      <div className="px-8 py-10 grid grid-cols-3 gap-5 animate-pulse">
        {[0,1,2].map(i => <div key={i} className="card h-36" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const activity = data.activity || [];
  const quick = [
    { icon:'Home',          label:'My Properties',   sub:`${data.stats[0].value} active parcels`, path:'/citizen/properties', accent:'#22a559' },
    { icon:'CreditCard',    label:'Pay Taxes',        sub:`${data.stats[2].value} due`,            action:'pay',               accent:'#c97a14', warn:true },
    { icon:'GitPullRequest',label:'Request Mutation', sub:'Transfer ownership',                    path:'/citizen/mutations/new', accent:'#2b6dd0' },
    { icon:'Scale',         label:'File a Dispute',   sub:'Raise an objection',                   action:'dispute',           accent:'#7a55d6' },
    { icon:'Upload',        label:'Upload Document',  sub:'PDF · JPG · 10MB',                     path:'/citizen/properties', accent:'#22a559' },
    { icon:'BadgeCheck',    label:'Get Certificate',  sub:'EC · Khata · RTC',                     action:'cert',              accent:'#2b6dd0' },
  ];

  const handleQuick = (q) => {
    if (q.path) { navigate(q.path); return; }
    if (q.action === 'pay')     { toast('Redirecting to payment gateway…', 'info'); return; }
    if (q.action === 'dispute') { toast('Dispute portal opening soon…', 'info'); return; }
    if (q.action === 'cert')    { toast('Certificate request submitted — ready in 2 business days', 'success'); return; }
  };

  const handleExport = () => {
    window.downloadCSV('dashboard_activity.csv', activity.map(a => ({
      id: a.id, title: a.title, property: a.property, date: a.date
    })));
    toast('Activity exported as CSV');
  };

  return (
    <PortalFrame portal="citizen" activeKey="dashboard" crumbs={['Home','Dashboard']}>
      <Toasts/>
      <PageHeader
        eyebrow="Citizen overview"
        title={<>Welcome back, <span className="display-italic">{user?.name?.split(' ')[0] || 'there'}</span>.</>}
        subtitle="Your records are up to date. Review pending tax dues before the late fee window closes."
        action={
          <div className="flex gap-2.5">
            <button onClick={handleExport} className="btn"><Icon name="Download" size={14}/> Export</button>
            <button onClick={() => navigate('/citizen/mutations/new')} className="btn btn-primary"><Icon name="Plus" size={14}/> New request</button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-8">

        {/* KPI row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <StatCard icon="Building2" accent="#22a559" label="Registered properties" value={data.stats[0].value} sub="Across your account" trend="+1 YoY" spark={[2,2,3,3,4,4,4]}/>
          <StatCard icon="IndianRupee" accent="#c97a14" label="Pending tax dues" value={data.stats[2].value} sub="Review before deadline" trend="-8.4%" trendDir="down" spark={[42,38,40,30,28,26,24]}/>
          <StatCard icon="Scale" accent="#b53224" label="Open disputes" value={data.stats[1].value} sub="Under review" spark={[0,1,1,0,0,1,1]}/>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Activity feed */}
          <div className="panel p-7 lg:col-span-3">
            <SectionHeader
              title="Recent activity"
              sub="Last 5 events across your records"
              action={
                <button onClick={() => navigate('/citizen/properties')} className="btn btn-ghost text-[12.5px]">
                  View all <Icon name="ArrowUpRight" size={12}/>
                </button>
              }
            />
            <div className="relative">
              <div className="absolute left-[15px] top-3 bottom-3 w-px" style={{background:'var(--line-2)'}}/>
              <div className="space-y-5">
                {activity.length === 0 && (
                  <div className="flex flex-col items-center py-8 gap-3">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{background:'var(--bg-2)'}}>
                      <Icon name="Inbox" size={20} className="text-ink-400"/>
                    </div>
                    <div className="text-[13px] text-ink-400">No recent activity</div>
                  </div>
                )}
                {activity.map((a,i)=>(
                  <div key={i} className="relative flex gap-4 items-start group cursor-pointer"
                       onClick={() => navigate('/citizen/mutations/new')}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center relative z-10 transition-transform group-hover:scale-110"
                         style={{background:'var(--blue-soft)', color:'#2b6dd0', border:'2px solid #2b6dd022', boxShadow:'0 0 0 4px var(--bg)'}}>
                      <Icon name='GitPullRequest' size={13}/>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="text-[13.5px] text-ink-900 font-semibold leading-snug group-hover:text-ink-700 transition-colors">{a.title}</div>
                      <div className="text-[11.5px] text-ink-400 mt-1 flex items-center gap-2">
                        <span className="font-mono bg-surface px-1.5 py-0.5 rounded" style={{border:'1px solid var(--line)'}}>{a.property}</span>
                        <span className="font-mono">{a.date}</span>
                      </div>
                    </div>
                    <div className="mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Icon name="ArrowRight" size={13} className="text-ink-400"/>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tax due panel */}
          <div className="panel lg:col-span-2 overflow-hidden flex flex-col">
            <div className="relative h-[140px]">
              <Aerial variant={3} parcel={false} className="absolute inset-0"/>
              <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.52)'}}/>
              <div className="absolute top-4 left-5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold"
                     style={{background:'rgba(201,122,20,0.92)', color:'#fff'}}>
                  <span className="dot" style={{background:'#fff'}}/> Action required
                </div>
              </div>
              <div className="absolute bottom-4 left-5 right-5">
                <div className="display text-[26px] text-white leading-none">Property tax</div>
                <div className="text-[12px] text-white/70 mt-1">FY 2025–26 · {data.stats[0].value} properties</div>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-baseline gap-2 mb-1">
                <div className="display text-[42px] text-ink-900 leading-none" style={{color:'#c97a14'}}>{data.stats[2].value}</div>
                <div className="text-[12.5px] text-ink-400">total due</div>
              </div>
              <div className="text-[11.5px] text-ink-400 mb-4">Pay before deadline to avoid 2% late penalty.</div>
              <div className="space-y-2 flex-1">
                {activity.slice(0,2).map((a,i)=>(
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl"
                       style={{background:'var(--amber-soft)', border:'1px solid #f5ddb0'}}>
                    <Icon name="Receipt" size={13} className="text-amber-700 shrink-0"/>
                    <div className="font-mono text-[11px] text-ink-700 truncate flex-1">{a.property}</div>
                    <div className="text-[10.5px] text-ink-400 font-mono shrink-0">{a.date}</div>
                  </div>
                ))}
              </div>
              <button onClick={() => toast('Opening payment gateway…', 'info')} className="btn btn-primary w-full justify-center mt-4">
                <Icon name="CreditCard" size={14}/> Pay all taxes
              </button>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div>
          <SectionHeader title="Quick actions" sub="Common citizen requests"/>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {quick.map((q,i)=>(
              <button key={i} onClick={() => handleQuick(q)} className="card p-4 text-left flex flex-col gap-3 group overflow-hidden relative">
                <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-[18px] opacity-0 group-hover:opacity-100 transition-opacity"
                     style={{background: q.accent}}/>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                     style={{background:`${q.accent}18`, color: q.accent}}>
                  <Icon name={q.icon} size={19}/>
                </div>
                <div className="flex-1">
                  <div className="text-[13.5px] font-semibold text-ink-900">{q.label}</div>
                  <div className="text-[11.5px] text-ink-400 mt-0.5">{q.sub}</div>
                </div>
                <div className="flex items-center gap-1 text-[11.5px] font-semibold transition-colors" style={{color: q.accent}}>
                  Open <Icon name="ArrowRight" size={11} className="transition-transform group-hover:translate-x-0.5"/>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>
    </PortalFrame>
  );
}

window.CitizenDashboard = CitizenDashboard;
