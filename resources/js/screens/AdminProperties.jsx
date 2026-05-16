import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

function AdminProperties() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi('/api/admin/properties', null);
  const [search, setSearch] = React.useState('');
  const [zone, setZone] = React.useState(searchParams.get('zone') || 'All');

  if (loading || !data) return <div className="p-8">Loading...</div>;

  const zones = ['All', ...(data.zones || [])];

  const filtered = (data.properties || []).filter(p => {
    const matchZone = zone === 'All' || p.zone === zone;
    const q = search.toLowerCase();
    return matchZone && (!q || p.uid.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.owner.toLowerCase().includes(q));
  });

  return (
    <PortalFrame portal="admin" activeKey="properties" crumbs={['Records', 'Properties']}>
      <Toasts />
      <PageHeader
        eyebrow="Registry"
        title={<>Property <span className="display-italic">registry</span></>}
        subtitle={`${(data.total || 0).toLocaleString()} parcels registered across all zones.`}
        action={
          <button onClick={() => { window.downloadCSV('properties.csv', filtered.map(p => ({ uid: p.uid, address: p.address, owner: p.owner, zone: p.zone, landUse: p.landUse, status: p.status, value: p.value }))); toast('Export downloaded'); }} className="btn">
            <Icon name="Download" size={14} /> Export
          </button>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-4 border-b flex-wrap" style={{ borderColor: 'var(--line)' }}>
            <div className="flex items-center gap-1.5 flex-wrap">
              {zones.map(z => (
                <button key={z} onClick={() => setZone(z)}
                        className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
                        style={zone === z ? { background: 'var(--ink)', color: '#fbf9f0' } : { color: 'var(--ink-2)' }}>
                  {z}
                </button>
              ))}
            </div>
            <div className="ml-auto relative">
              <input className="input-field pl-9 text-[12.5px] py-2" placeholder="Search UID, address, owner…"
                     value={search} onChange={e => setSearch(e.target.value)} style={{ width: 240 }} />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13} /></span>
            </div>
          </div>
          <table className="tl-table">
            <thead>
              <tr>
                <th>Property UID</th><th>Address</th><th>Owner</th><th>Zone</th>
                <th>Land use</th><th>Area</th><th>Est. value</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center text-ink-500 py-8">No properties match your filter.</td></tr>
              )}
              {filtered.map((p, i) => (
                <tr key={i}>
                  <td className="font-mono text-[12.5px] text-ink-900">{p.uid}</td>
                  <td className="text-ink-900 max-w-[180px] truncate">{p.address}</td>
                  <td className="text-ink-900">{p.owner}</td>
                  <td className="font-mono text-[12px] text-ink-700">{p.zone}</td>
                  <td className="text-[12.5px] text-ink-700">{p.landUse}</td>
                  <td className="font-mono text-[12px] text-ink-700">{p.area}</td>
                  <td className="font-mono text-[12.5px] text-ink-900">{p.value}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="text-right">
                    <button onClick={() => navigate(`/citizen/properties/${p.id}`)} className="text-ink-500 hover:text-ink-900">
                      <Icon name="ChevronRight" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-6 py-3 border-t text-[12px] text-ink-500" style={{ borderColor: 'var(--line)' }}>
            Showing {filtered.length} of {data.total} properties
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}

window.AdminProperties = AdminProperties;
