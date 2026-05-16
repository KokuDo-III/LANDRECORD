import React from 'react';

function AdminAuditLog() {
  const { data, loading } = window.useApi('/api/admin/audit', null);
  const [search, setSearch] = React.useState('');
  if (loading || !data) return <div className="p-8">Loading...</div>;

  const filtered = (data.logs || []).filter(l => {
    const q = search.toLowerCase();
    return !q || l.action.toLowerCase().includes(q) || l.user.toLowerCase().includes(q) || l.details.toLowerCase().includes(q);
  });

  return (
    <PortalFrame portal="admin" activeKey="audit" crumbs={['System', 'Audit Log']}>
      <PageHeader
        eyebrow="System security"
        title={<>Audit <span className="display-italic">log</span></>}
        subtitle="Immutable record of all user actions and system events."
        action={
          <button onClick={() => window.downloadCSV('audit_log.csv', filtered.map(l => ({ time: l.time, user: l.user, role: l.role, action: l.action, details: l.details, ip: l.ip })))} className="btn">
            <Icon name="Download" size={14} /> Export log
          </button>
        }
      />

      <div className="px-8 pb-10">
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="text-[13px] text-ink-700">{filtered.length} entries</div>
            <div className="relative">
              <input className="input-field pl-9 text-[12.5px] py-2" placeholder="Search action, user, details…"
                     value={search} onChange={e => setSearch(e.target.value)} style={{ width: 280 }} />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13} /></span>
            </div>
          </div>
          <table className="tl-table">
            <thead>
              <tr><th>Time</th><th>User</th><th>Role</th><th>Action</th><th>Details</th><th>IP address</th></tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center text-ink-500 py-8">No log entries found.</td></tr>
              )}
              {filtered.map((l, i) => (
                <tr key={i}>
                  <td className="font-mono text-[11.5px] text-ink-700 whitespace-nowrap">{l.time}</td>
                  <td className="text-ink-900 font-medium">{l.user}</td>
                  <td className="capitalize text-[12px] text-ink-500">{l.role}</td>
                  <td className="text-ink-900">{l.action}</td>
                  <td className="text-ink-700 max-w-[240px] truncate text-[12.5px]">{l.details}</td>
                  <td className="font-mono text-[11.5px] text-ink-500">{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PortalFrame>
  );
}

window.AdminAuditLog = AdminAuditLog;
