import React from 'react';

function AdminTaxEngine() {
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi('/api/admin/tax', null);
  if (loading || !data) return <div className="p-8">Loading...</div>;

  return (
    <PortalFrame portal="admin" activeKey="tax" crumbs={['Operations', 'Tax Engine']}>
      <Toasts />
      <PageHeader
        eyebrow="Revenue management"
        title={<>Tax <span className="display-italic">engine</span></>}
        subtitle="Property tax rates, collection status, and delinquency management."
        action={
          <button onClick={() => toast('Tax rate changes saved — pending council approval', 'info')} className="btn btn-primary">
            <Icon name="Save" size={14} /> Save changes
          </button>
        }
      />

      <div className="px-8 pb-10 space-y-6">
        <div className="grid grid-cols-3 gap-5">
          {(data.stats || []).map((s, i) => (
            <div key={i} className="card p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                   style={{ background: `${s.color}1f`, color: s.color }}>
                <Icon name={s.icon} size={20} />
              </div>
              <div>
                <div className="text-[11px] text-ink-500 uppercase tracking-wider">{s.label}</div>
                <div className="display text-[28px] text-ink-900 leading-tight mt-0.5">{s.value}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="panel lg:col-span-2 overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <h3 className="display text-[20px] text-ink-900">Tax rates</h3>
              <div className="text-[11.5px] text-ink-500 mt-1">Annual rates by property type</div>
            </div>
            <table className="tl-table">
              <thead>
                <tr><th>Property type</th><th>Rate</th><th>Penalty</th><th>Rebate</th></tr>
              </thead>
              <tbody>
                {(data.rates || []).map((r, i) => (
                  <tr key={i}>
                    <td className="text-ink-900 font-medium">{r.type}</td>
                    <td className="font-mono text-[13px] font-semibold text-ink-900">{r.rate}</td>
                    <td className="font-mono text-[12px]" style={{ color: '#b53224' }}>{r.penalty}</td>
                    <td className="font-mono text-[12px]" style={{ color: '#22a559' }}>{r.rebate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel lg:col-span-3 overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b" style={{ borderColor: 'var(--line)' }}>
              <div>
                <h3 className="display text-[20px] text-ink-900">Delinquent accounts</h3>
                <div className="text-[11.5px] text-ink-500 mt-1">Unpaid tax · highest outstanding first</div>
              </div>
              <button onClick={() => { window.downloadCSV('delinquent.csv', data.delinquent); toast('Delinquency report exported'); }} className="btn text-[12px]">
                <Icon name="Download" size={13} /> Export
              </button>
            </div>
            <table className="tl-table">
              <thead>
                <tr><th>Property UID</th><th>Owner</th><th>Zone</th><th>Fiscal year</th><th>Amount due</th><th></th></tr>
              </thead>
              <tbody>
                {(data.delinquent || []).length === 0 && (
                  <tr><td colSpan={6} className="text-center text-ink-500 py-8">No delinquent accounts.</td></tr>
                )}
                {(data.delinquent || []).map((d, i) => (
                  <tr key={i}>
                    <td className="font-mono text-[12.5px] text-ink-900">{d.uid}</td>
                    <td className="text-ink-900">{d.owner}</td>
                    <td className="font-mono text-[12px] text-ink-700">{d.zone}</td>
                    <td className="font-mono text-[12px] text-ink-700">{d.year}</td>
                    <td className="font-mono text-[13px] font-semibold" style={{ color: '#b53224' }}>{d.amount}</td>
                    <td className="text-right">
                      <button onClick={() => toast(`Notice sent to ${d.owner}`)} className="btn px-2 py-1 text-[12px]">
                        <Icon name="Bell" size={12} /> Notify
                      </button>
                    </td>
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

window.AdminTaxEngine = AdminTaxEngine;
