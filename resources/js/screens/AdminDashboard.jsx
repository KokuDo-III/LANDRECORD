import React from 'react';
import { useNavigate } from 'react-router-dom';

function AdminDashboard() {
  const navigate = useNavigate();
  const { data, loading } = window.useApi('/api/admin/dashboard', null);

  if (loading || !data) return (
    <PortalFrame portal="admin" activeKey="dashboard" crumbs={['Overview','Dashboard']}>
      <div className="px-8 py-10 grid grid-cols-4 gap-5 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-32" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const quickLinks = [
    { icon:'Database',   label:'Properties', sub:'Registry & parcels',    path:'/admin/properties', color:'#2b6dd0' },
    { icon:'Map',        label:'Zones',       sub:'Geographic zones',      path:'/admin/zones',      color:'#7a55d6' },
    { icon:'Users',      label:'Users',       sub:'Accounts & roles',      path:'/admin/users',      color:'#22a559' },
    { icon:'Calculator', label:'Tax Engine',  sub:'Rates & collection',    path:'/admin/tax',        color:'#c97a14' },
    { icon:'ScrollText', label:'Audit Log',   sub:'System activity trace', path:'/admin/audit',      color:'#b53224' },
    { icon:'Settings',   label:'Settings',    sub:'System configuration',  path:'/admin/settings',   color:'#8a8f82' },
  ];

  return (
    <PortalFrame portal="admin" activeKey="dashboard" crumbs={['Overview', 'Dashboard']}>
      <PageHeader
        eyebrow="System overview"
        title={<>Admin <span className="display-italic">dashboard</span></>}
        subtitle="Real-time overview of the TerraLedger land registry system."
      />

      <div className="px-8 pb-10 space-y-6">

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {data.kpis.map((k, i) => (
            <div key={i} className="card p-5 overflow-hidden flex flex-col">
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                     style={{background:`${k.color}1f`, color: k.color}}>
                  <Icon name={k.icon} size={19}/>
                </div>
                {k.trend && k.trend !== '—' && (
                  <div className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full"
                       style={{
                         background: k.trendUp ? '#dbf0e2' : '#fae0db',
                         color:      k.trendUp ? '#22a559' : '#b53224',
                       }}>
                    <Icon name={k.trendUp ? 'ArrowUpRight' : 'ArrowDownRight'} size={10}/>
                    {k.trend}
                  </div>
                )}
              </div>
              <div className="mt-5 display text-[38px] tracking-tight text-ink-900 leading-none">{k.value}</div>
              <div className="text-[12.5px] text-ink-500 mt-2">{k.label}</div>
              {k.spark && (
                <div className="mt-4">
                  <Sparkline data={k.spark} color={k.color} width={240} height={36}/>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick links */}
        <div>
          <div className="mb-4">
            <h3 className="display text-[20px] text-ink-900 leading-none">System modules</h3>
            <div className="text-[12.5px] text-ink-400 mt-1.5">Navigate to any section of the registry</div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {quickLinks.map(item => (
              <div key={item.label} onClick={() => navigate(item.path)}
                   className="card p-4 flex items-center gap-4 cursor-pointer group overflow-hidden relative">
                <div className="absolute top-0 left-0 bottom-0 w-1 rounded-l-[18px] opacity-0 group-hover:opacity-100 transition-opacity"
                     style={{background: item.color}}/>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                     style={{background:`${item.color}18`, color: item.color}}>
                  <Icon name={item.icon} size={19}/>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-ink-900">{item.label}</div>
                  <div className="text-[11.5px] text-ink-400 mt-0.5">{item.sub}</div>
                </div>
                <Icon name="ArrowRight" size={14} className="text-ink-300 shrink-0 transition-transform group-hover:translate-x-1"/>
              </div>
            ))}
          </div>
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="panel overflow-hidden">
            <div className="px-6 pt-5 pb-4 border-b flex items-center justify-between" style={{borderColor:'var(--line)'}}>
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">Recent mutations</h3>
                <div className="text-[11.5px] text-ink-400 mt-1">Latest 5 filed applications</div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                    style={{background:'var(--blue-soft)', color:'#2b6dd0'}}>
                {data.recentMutations.length} new
              </span>
            </div>
            <table className="tl-table">
              <thead>
                <tr><th>ID</th><th>Property</th><th>Stage</th><th>Filed by</th><th>When</th></tr>
              </thead>
              <tbody>
                {data.recentMutations.length === 0 && (
                  <tr><td colSpan={5}>
                    <div className="flex flex-col items-center py-8 gap-2">
                      <Icon name="Inbox" size={20} className="text-ink-300"/>
                      <span className="text-[13px] text-ink-400">No mutations yet</span>
                    </div>
                  </td></tr>
                )}
                {data.recentMutations.map((m, i) => (
                  <tr key={i}>
                    <td className="font-mono text-[12px] text-ink-900 font-semibold">{m.id}</td>
                    <td className="font-mono text-[12px] text-ink-500">{m.property}</td>
                    <td><StatusBadge status={m.badge}/></td>
                    <td className="text-[13px] text-ink-900">{m.user}</td>
                    <td className="text-[12px] text-ink-400">{m.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel overflow-hidden">
            <div className="px-6 pt-5 pb-4 border-b flex items-center justify-between" style={{borderColor:'var(--line)'}}>
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">New accounts</h3>
                <div className="text-[11.5px] text-ink-400 mt-1">Latest 5 registered users</div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                    style={{background:'var(--leaf-soft)', color:'#22a559'}}>
                {data.recentUsers.length} new
              </span>
            </div>
            <table className="tl-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
              <tbody>
                {data.recentUsers.length === 0 && (
                  <tr><td colSpan={4}>
                    <div className="flex flex-col items-center py-8 gap-2">
                      <Icon name="Users" size={20} className="text-ink-300"/>
                      <span className="text-[13px] text-ink-400">No users yet</span>
                    </div>
                  </td></tr>
                )}
                {data.recentUsers.map((u, i) => (
                  <tr key={i}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                             style={{background:'var(--ink)', color:'#fbf9f0'}}>
                          {u.name.split(' ').map(w=>w[0]).slice(0,2).join('')}
                        </div>
                        <span className="font-semibold text-ink-900">{u.name}</span>
                      </div>
                    </td>
                    <td className="font-mono text-[12px] text-ink-500">{u.email}</td>
                    <td>
                      <span className="capitalize text-[11.5px] font-semibold px-2 py-0.5 rounded-full"
                            style={{background:'var(--bg-2)', color:'var(--ink-2)'}}>
                        {u.role}
                      </span>
                    </td>
                    <td className="text-[12px] text-ink-400">{u.joined}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </PortalFrame>
  );
}

window.AdminDashboard = AdminDashboard;
