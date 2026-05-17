import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

const ROLE_STYLE = {
  admin:         { bg: '#fbe8d0', color: '#a85a0c', dot: '#c97a14' },
  officer:       { bg: '#dde9fb', color: '#1f4d99', dot: '#2b6dd0' },
  field_officer: { bg: '#dbf0e2', color: '#0f5a2a', dot: '#22a559' },
  doc_officer:   { bg: '#ede8fb', color: '#5a3d99', dot: '#7a55d6' },
  sub_registrar: { bg: '#fbe8d0', color: '#a85a0c', dot: '#c97a14' },
  citizen:       { bg: '#efece0', color: '#5a665b', dot: '#8a8f82' },
};

const ROLE_LABELS = {
  admin:         'District Registrar',
  officer:       'Officer (Generic)',
  field_officer: 'Field Inspector',
  doc_officer:   'Document Officer',
  sub_registrar: 'Sub-Registrar',
  citizen:       'Citizen',
};

function AdminUsers() {
  const { toast, Toasts }   = window.useToast();
  const { data, loading }   = window.useApi('/api/admin/users', null);
  const [tab, setTab]       = React.useState('All');
  const [search, setSearch] = React.useState('');
  const [selected, setSelected] = React.useState(null);
  const [changing, setChanging] = React.useState(false);
  const [users, setUsers]   = React.useState(null);

  React.useEffect(() => {
    if (data?.users) setUsers(data.users);
  }, [data]);

  if (loading || !users) return (
    <PortalFrame portal="admin" activeKey="users" crumbs={['Records', 'Users']}>
      <div className="px-8 py-10 space-y-3 animate-pulse">
        {[0,1,2,3,4].map(i => <div key={i} className="card h-14" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const roleCounts = { All: users.length };
  users.forEach(u => { roleCounts[u.role] = (roleCounts[u.role] || 0) + 1; });

  const filtered = users.filter(u => {
    const matchTab = tab === 'All' || u.role === tab;
    const q = search.toLowerCase();
    return matchTab && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  });

  const changeRole = async (userId, newRole) => {
    setChanging(true);
    const token = localStorage.getItem('tl_token');
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed');

      // Update local state instantly
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
      if (selected?.id === userId) setSelected(s => ({ ...s, role: newRole }));
      toast(`Role updated to ${newRole}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setChanging(false);
    }
  };

  return (
    <PortalFrame portal="admin" activeKey="users" crumbs={['Records', 'Users']}>
      <Toasts/>
      <PageHeader
        eyebrow="Account management"
        title={<>System <span className="display-italic">users</span></>}
        subtitle={`${users.length} registered accounts across all roles.`}
        action={
          <button onClick={() => { window.downloadCSV('users.csv', filtered.map(u => ({ name:u.name, email:u.email, role:u.role, properties:u.properties, joined:u.joined }))); toast('Exported'); }}
                  className="btn">
            <Icon name="Download" size={14}/> Export
          </button>
        }
      />

      <div className="px-8 pb-10">
        <div className="panel overflow-hidden">

          {/* Filters */}
          <div className="flex items-center gap-3 px-6 py-4 border-b" style={{borderColor:'var(--line)'}}>
            <div className="flex items-center gap-1.5">
              {['All','admin','sub_registrar','field_officer','doc_officer','officer','citizen'].map(r => (
                <button key={r} onClick={() => setTab(r)}
                        className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
                        style={tab===r ? {background:'var(--ink)',color:'#fbf9f0'} : {color:'var(--ink-2)'}}>
                  {ROLE_LABELS[r] || r}{roleCounts[r] != null ? ` · ${roleCounts[r]}` : ''}
                </button>
              ))}
            </div>
            <div className="ml-auto relative">
              <input className="input-field pl-9 text-[12.5px] py-2" placeholder="Search name or email…"
                     value={search} onChange={e => setSearch(e.target.value)} style={{width:220}}/>
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
            </div>
          </div>

          {/* Table */}
          <table className="tl-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Properties</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center text-ink-500 py-8">No users found.</td></tr>
              )}
              {filtered.map((u, i) => {
                const rs = ROLE_STYLE[u.role] || ROLE_STYLE.citizen;
                return (
                  <tr key={i} className="cursor-pointer" onClick={() => setSelected(u)}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0"
                             style={{background: rs.bg, color: rs.color}}>
                          {u.name[0].toUpperCase()}
                        </div>
                        <span className="font-semibold text-ink-900">{u.name}</span>
                      </div>
                    </td>
                    <td className="font-mono text-[12px] text-ink-700">{u.email}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium capitalize"
                            style={{background: rs.bg, color: rs.color}}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{background: rs.dot}}/>
                        {ROLE_LABELS[u.role] || u.role}
                      </span>
                    </td>
                    <td className="font-mono text-[12.5px] text-ink-900">{u.properties}</td>
                    <td className="font-mono text-[12px] text-ink-500">{u.joined}</td>
                    <td className="text-right">
                      <button className="p-1.5 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-ink-50 transition-colors">
                        <Icon name="ChevronRight" size={14}/>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="px-6 py-3 border-t text-[12px] text-ink-500" style={{borderColor:'var(--line)'}}>
            Showing {filtered.length} of {users.length} users
          </div>
        </div>
      </div>

      {/* User detail + role management slide-over */}
      {selected && (
        <>
          <div className="fixed inset-0 z-40" style={{background:'rgba(14,24,18,0.4)', backdropFilter:'blur(3px)'}}
               onClick={() => setSelected(null)}/>
          <div className="fixed right-0 top-0 bottom-0 z-50 w-[400px] flex flex-col overflow-y-auto"
               style={{background:'var(--bg)', borderLeft:'1px solid var(--line)', boxShadow:'-20px 0 60px rgba(14,24,18,0.15)'}}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
              <div className="text-[16px] font-semibold text-ink-900">Manage user</div>
              <button onClick={() => setSelected(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>

            <div className="p-6 space-y-5 flex-1">

              {/* User info */}
              <div className="flex items-center gap-4 p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-[20px] font-bold shrink-0"
                     style={{background: ROLE_STYLE[selected.role]?.bg, color: ROLE_STYLE[selected.role]?.color}}>
                  {selected.name[0].toUpperCase()}
                </div>
                <div>
                  <div className="text-[16px] font-semibold text-ink-900">{selected.name}</div>
                  <div className="font-mono text-[12px] text-ink-500 mt-0.5">{selected.email}</div>
                  <div className="text-[11.5px] text-ink-400 mt-0.5">Joined {selected.joined}</div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                  <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Properties</div>
                  <div className="display text-[28px] text-ink-900">{selected.properties}</div>
                </div>
                <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                  <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Current role</div>
                  <div className="text-[14px] font-semibold mt-1" style={{color: ROLE_STYLE[selected.role]?.color}}>
                    {ROLE_LABELS[selected.role] || selected.role}
                  </div>
                </div>
              </div>

              {/* Role change */}
              <div className="p-5 rounded-2xl" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
                <div className="text-[13px] font-semibold text-ink-900 mb-1">Change role</div>
                <div className="text-[12px] text-ink-400 mb-4">
                  Admins control the full system. Officers manage mutations and field work. Citizens can only access their own data.
                </div>

                <div className="space-y-2.5">
                  {[
                    { role:'citizen',       label:'Citizen',        desc:'Own property access only',                  icon:'User'          },
                    { role:'field_officer', label:'Field Inspector', desc:'Field visits & property registration review',icon:'MapPin'        },
                    { role:'doc_officer',   label:'Doc Officer',    desc:'Document verification only',                 icon:'FileCheck'     },
                    { role:'sub_registrar', label:'Sub-Registrar',  desc:'Full mutation queue, legal & senior stages', icon:'Scale'         },
                    { role:'admin',         label:'Registrar',      desc:'Full system control',                        icon:'Settings'      },
                  ].map(({ role, label, desc, icon }) => {
                    const rs = ROLE_STYLE[role];
                    const active = selected.role === role;
                    return (
                      <button key={role}
                              onClick={() => !active && !changing && changeRole(selected.id, role)}
                              disabled={active || changing}
                              className="w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all"
                              style={active
                                ? {background: rs.bg, border:`1.5px solid ${rs.dot}40`}
                                : {background:'var(--bg)', border:'1.5px solid var(--line)', opacity: changing ? 0.6 : 1}}>
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                             style={{background: active ? `${rs.dot}20` : 'var(--surface)', color: active ? rs.dot : '#8a8f82'}}>
                          <Icon name={icon} size={15}/>
                        </div>
                        <div className="flex-1">
                          <div className="text-[13px] font-semibold" style={{color: active ? rs.color : 'var(--ink)'}}>
                            {label}
                          </div>
                          <div className="text-[11.5px]" style={{color: active ? rs.color + '99' : 'var(--mute)'}}>
                            {desc}
                          </div>
                        </div>
                        {active && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{background:`${rs.dot}20`, color: rs.dot}}>
                            CURRENT
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Warning for admin role */}
              {selected.role === 'admin' && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl"
                     style={{background:'var(--amber-soft)', border:'1px solid rgba(201,122,20,0.2)'}}>
                  <Icon name="TriangleAlert" size={14} style={{color:'#c97a14', marginTop:1, shrink:0}}/>
                  <div className="text-[12px]" style={{color:'#a85a0c'}}>
                    This user has full admin access. Only demote if you are sure.
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.AdminUsers = AdminUsers;
