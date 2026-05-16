import React from 'react';

function AdminUsers() {
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi('/api/admin/users', null);
  const [tab, setTab] = React.useState('All');
  const [search, setSearch] = React.useState('');

  if (loading || !data) return <div className="p-8">Loading...</div>;

  const roleCounts = { All: data.users.length };
  data.users.forEach(u => { roleCounts[u.role] = (roleCounts[u.role] || 0) + 1; });

  const filtered = (data.users || []).filter(u => {
    const matchTab = tab === 'All' || u.role === tab;
    const q = search.toLowerCase();
    return matchTab && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  });

  const roleStyle = role => ({
    admin:   { background: '#fbe8d0', color: '#a85a0c' },
    officer: { background: '#dde9fb', color: '#1f4d99' },
    citizen: { background: '#efece0', color: '#5a665b' },
  }[role] || { background: '#efece0', color: '#5a665b' });

  return (
    <PortalFrame portal="admin" activeKey="users" crumbs={['Records', 'Users']}>
      <Toasts />
      <PageHeader
        eyebrow="Account management"
        title={<>System <span className="display-italic">users</span></>}
        subtitle={`${data.users.length} registered accounts across all roles.`}
        action={
          <button onClick={() => { window.downloadCSV('users.csv', filtered.map(u => ({ name: u.name, email: u.email, role: u.role, zone: u.zone, properties: u.properties, joined: u.joined }))); toast('User list exported'); }} className="btn">
            <Icon name="Download" size={14} /> Export
          </button>
        }
      />

      <div className="px-8 pb-10">
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-4 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5">
              {['All', 'admin', 'officer', 'citizen'].map(r => (
                <button key={r} onClick={() => setTab(r)}
                        className="px-3 py-1.5 rounded-full text-[12.5px] font-medium capitalize"
                        style={tab === r ? { background: 'var(--ink)', color: '#fbf9f0' } : { color: 'var(--ink-2)' }}>
                  {r}{roleCounts[r] != null ? ` · ${roleCounts[r]}` : ''}
                </button>
              ))}
            </div>
            <div className="ml-auto relative">
              <input className="input-field pl-9 text-[12.5px] py-2" placeholder="Search name or email…"
                     value={search} onChange={e => setSearch(e.target.value)} style={{ width: 220 }} />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13} /></span>
            </div>
          </div>
          <table className="tl-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Zone</th><th>Properties</th><th>Joined</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center text-ink-500 py-8">No users found.</td></tr>
              )}
              {filtered.map((u, i) => (
                <tr key={i}>
                  <td className="font-semibold text-ink-900">{u.name}</td>
                  <td className="font-mono text-[12px] text-ink-700">{u.email}</td>
                  <td>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium capitalize"
                          style={roleStyle(u.role)}>
                      {u.role}
                    </span>
                  </td>
                  <td className="text-ink-700">{u.zone}</td>
                  <td className="font-mono text-[12.5px] text-ink-900">{u.properties}</td>
                  <td className="font-mono text-[12px] text-ink-700">{u.joined}</td>
                  <td className="text-right">
                    <button onClick={() => toast(`${u.name} — user detail view coming in v2.5`, 'info')} className="text-ink-500 hover:text-ink-900">
                      <Icon name="MoreHorizontal" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-3 border-t text-[12px] text-ink-500" style={{ borderColor: 'var(--line)' }}>
            Showing {filtered.length} of {data.users.length} users
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}

window.AdminUsers = AdminUsers;
