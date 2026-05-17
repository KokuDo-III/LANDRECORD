import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function CitizenReceipts() {
  const { data, loading } = window.useApi('/api/citizen/receipts', null);
  const [tab, setTab]     = React.useState('all');
  const [search, setSearch] = React.useState('');
  const { toast, Toasts } = window.useToast();

  if (loading || !data) return (
    <PortalFrame portal="citizen" activeKey="receipts" crumbs={['Citizen', 'Receipts']}>
      <div className="px-8 py-10 space-y-4 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-16" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const { payments, totalPaid, totalDue } = data;

  const tabs = [
    { key: 'all',  label: 'All',     count: payments.length },
    { key: 'paid', label: 'Paid',    count: payments.filter(p => p.status === 'paid').length },
    { key: 'due',  label: 'Due',     count: payments.filter(p => p.status === 'due').length },
  ];

  const filtered = payments.filter(p => {
    if (tab !== 'all' && p.status !== tab) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (p.receipt_number || '').toLowerCase().includes(q)
          || (p.property?.uid || '').toLowerCase().includes(q)
          || (p.property?.address || '').toLowerCase().includes(q)
          || (p.fiscal_year || '').includes(q);
    }
    return true;
  });

  const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  return (
    <PortalFrame portal="citizen" activeKey="receipts" crumbs={['Citizen', 'Receipts']}>
      <Toasts/>
      <PageHeader
        eyebrow="Tax history"
        title={<>Tax <span className="display-italic">receipts</span></>}
        subtitle="Your property tax payment history and outstanding dues."
        action={
          <button onClick={() => { window.downloadCSV('tax_receipts.csv', filtered.map(p => ({ receipt: p.receipt_number, property: p.property?.uid, year: p.fiscal_year, amount: p.amount, status: p.status, paid_on: p.paid_at||'—' }))); toast('Receipts exported'); }}
                  className="btn">
            <Icon name="Download" size={14}/> Export
          </button>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { label: 'Total Payments', value: payments.length,                          display: String(payments.length),  color:'#2b6dd0', icon:'Receipt' },
            { label: 'Total Paid',     value: totalPaid,                                display: fmt(totalPaid),           color:'#22a559', icon:'CheckCircle2' },
            { label: 'Outstanding',    value: totalDue,                                 display: fmt(totalDue),            color: totalDue > 0 ? '#b53224' : '#22a559', icon:'AlertCircle' },
          ].map((s, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 rounded-t-[18px]" style={{background: s.color}}/>
              <div className="p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`, color: s.color}}>
                  <Icon name={s.icon} size={20}/>
                </div>
                <div>
                  <div className="display text-[26px] leading-none" style={{color: s.color}}>{s.display}</div>
                  <div className="text-[12.5px] text-ink-500 mt-1">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Due banner */}
        {totalDue > 0 && (
          <div className="flex items-center justify-between px-5 py-4 rounded-2xl"
               style={{background:'var(--red-soft)', border:'1px solid rgba(181,50,36,0.2)'}}>
            <div className="flex items-center gap-3">
              <Icon name="AlertTriangle" size={16} style={{color:'var(--red)'}}/>
              <span className="text-[13.5px] font-semibold" style={{color:'var(--red)'}}>
                {fmt(totalDue)} outstanding — pay before the deadline to avoid penalties.
              </span>
            </div>
            <button onClick={() => toast('Redirecting to payment gateway…')}
                    className="btn btn-primary text-[12.5px] px-4 py-2">
              <Icon name="CreditCard" size={13}/> Pay now
            </button>
          </div>
        )}

        {/* Tabs + search */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex gap-1 p-1 rounded-xl" style={{background:'var(--surface)'}}>
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-all ${tab===t.key ? 'bg-ink-900 text-[#fbf9f0]' : 'text-ink-500 hover:text-ink-900'}`}>
                {t.label}
                <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${tab===t.key ? 'bg-white/20 text-white' : 'bg-ink-100 text-ink-500'}`}>{t.count}</span>
              </button>
            ))}
          </div>
          <div className="relative">
            <input className="input-field pl-9 w-64 text-[13px]" placeholder="Search receipts…"
                   value={search} onChange={e => setSearch(e.target.value)}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Search" size={14}/></span>
          </div>
        </div>

        {/* Receipts table */}
        <div className="panel overflow-hidden">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{background:'var(--surface)'}}>
                <Icon name="ReceiptText" size={22} className="text-ink-400"/>
              </div>
              <div className="text-[13px] text-ink-400">No records found</div>
            </div>
          ) : (
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Receipt No.</th><th>Property</th><th>Fiscal Year</th><th>Amount</th><th>Paid On</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td className="font-mono text-[12.5px] font-semibold text-ink-900">{p.receipt_number}</td>
                    <td>
                      <div className="text-[13px] text-ink-900 font-medium truncate max-w-[140px]">{p.property?.address || '—'}</div>
                      <div className="font-mono text-[10.5px] text-ink-400">{p.property?.uid || '—'}</div>
                    </td>
                    <td className="text-[13px] text-ink-700 font-medium">{p.fiscal_year}</td>
                    <td className="font-mono text-[13px] font-bold text-ink-900">{fmt(p.amount)}</td>
                    <td className="text-[12.5px] text-ink-500">{p.paid_at || <span className="text-rose-600 font-medium">Unpaid</span>}</td>
                    <td>
                      {p.status === 'paid'
                        ? <StatusBadge status="paid"/>
                        : <StatusBadge status="due"/>}
                    </td>
                    <td className="text-right">
                      {p.status === 'paid' ? (
                        <button onClick={() => window.downloadCSV(`receipt_${p.receipt_number}.csv`, [{
                                  receipt_number: p.receipt_number,
                                  property_uid:   p.property?.uid || '—',
                                  address:        p.property?.address || '—',
                                  fiscal_year:    p.fiscal_year,
                                  amount:         fmt(p.amount),
                                  paid_on:        p.paid_at,
                                  status:         'PAID',
                                }])}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-ink-600 hover:text-ink-900 hover:bg-ink-50 transition-colors"
                                style={{border:'1px solid var(--line)'}}>
                          <Icon name="Download" size={12}/> Receipt
                        </button>
                      ) : (
                        <button onClick={() => toast('Redirecting to payment gateway…')}
                                className="btn btn-primary text-[12px] px-3 py-1.5">
                          <Icon name="CreditCard" size={12}/> Pay
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </PortalFrame>
  );
}

window.CitizenReceipts = CitizenReceipts;
