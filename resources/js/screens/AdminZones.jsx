import React from 'react';
import { useNavigate } from 'react-router-dom';

function AdminZones() {
  const navigate = useNavigate();
  const { data, loading } = window.useApi('/api/admin/zones', null);
  if (loading || !data) return <div className="p-8">Loading...</div>;

  const colors = ['#2b6dd0', '#22a559', '#c97a14', '#7a55d6', '#b53224', '#0e1812', '#8a8f82'];

  return (
    <PortalFrame portal="admin" activeKey="zones" crumbs={['Records', 'Zones']}>
      <PageHeader
        eyebrow="Geographic management"
        title={<>Zone <span className="display-italic">overview</span></>}
        subtitle="Property distribution and tax collection metrics across all administrative zones."
      />

      <div className="px-8 pb-10 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
          {(data.zones || []).map((z, i) => (
            <div key={i} className="card p-5">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center"
                     style={{ background: `${colors[i % colors.length]}1f`, color: colors[i % colors.length] }}>
                  <Icon name="Map" size={19} />
                </div>
                {z.pendingMutations > 0 && (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                        style={{ background: 'var(--amber-soft)', color: '#c97a14' }}>
                    {z.pendingMutations} pending
                  </span>
                )}
              </div>
              <div className="display text-[24px] tracking-tight text-ink-900 leading-tight">{z.name}</div>
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-500 flex items-center gap-1.5"><Icon name="Database" size={12} /> Properties</span>
                  <span className="font-mono font-semibold text-ink-900">{z.properties.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-500 flex items-center gap-1.5"><Icon name="IndianRupee" size={12} /> Total value</span>
                  <span className="font-mono font-semibold text-ink-900">{z.totalValue}</span>
                </div>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-500 flex items-center gap-1.5"><Icon name="TrendingUp" size={12} /> Tax collected</span>
                  <span className="font-mono font-semibold" style={{ color: '#22a559' }}>{z.revenue}</span>
                </div>
              </div>
              <button onClick={() => navigate(`/admin/properties?zone=${encodeURIComponent(z.name)}`)}
                      className="btn w-full justify-center mt-4 text-[12.5px]">
                <Icon name="ArrowRight" size={12} /> View properties
              </button>
            </div>
          ))}
        </div>

        {(data.zones || []).length > 0 && (
          <div className="panel overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <h3 className="display text-[20px] text-ink-900">Zone comparison</h3>
              <div className="text-[11.5px] text-ink-500 mt-1">Property count by zone</div>
            </div>
            <div className="p-6">
              <BarChart
                accent="#2b6dd0"
                data={(data.zones || []).map(z => ({ label: z.name, label2: z.properties.toLocaleString(), value: z.properties }))}
              />
            </div>
          </div>
        )}
      </div>
    </PortalFrame>
  );
}

window.AdminZones = AdminZones;
