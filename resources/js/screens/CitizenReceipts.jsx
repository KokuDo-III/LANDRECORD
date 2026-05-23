import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function printReceipt(p, fmt) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Receipt ${p.receipt_number}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Inter',sans-serif; background:#f4f1e6; display:flex; justify-content:center; padding:40px 20px; }
  .receipt { background:#fff; width:520px; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.10); }
  .header { background:#0e1812; padding:28px 32px; }
  .header h1 { color:#fbf9f0; font-size:22px; font-weight:700; letter-spacing:-0.5px; }
  .header p { color:rgba(251,249,240,0.55); font-size:12px; margin-top:4px; }
  .badge { display:inline-flex; align-items:center; gap:6px; background:#22a559; color:#fff; border-radius:999px; padding:4px 12px; font-size:11px; font-weight:700; margin-top:14px; }
  .body { padding:28px 32px; }
  .receipt-no { font-family:monospace; font-size:13px; color:#5a665b; margin-bottom:20px; }
  .row { display:flex; justify-content:space-between; align-items:flex-start; padding:12px 0; border-bottom:1px solid #ede9dc; }
  .row:last-child { border-bottom:none; }
  .row .label { font-size:12px; color:#8a8f82; text-transform:uppercase; letter-spacing:0.06em; }
  .row .value { font-size:13px; font-weight:600; color:#0e1812; text-align:right; max-width:280px; }
  .row .value.mono { font-family:monospace; }
  .amount-box { background:#f4f1e6; border-radius:12px; padding:20px 24px; margin:20px 0; display:flex; justify-content:space-between; align-items:center; }
  .amount-box .lbl { font-size:11px; color:#8a8f82; text-transform:uppercase; letter-spacing:0.08em; }
  .amount-box .val { font-family:monospace; font-size:28px; font-weight:700; color:#0e1812; }
  .footer { background:#f8f6ee; border-top:1px solid #ede9dc; padding:16px 32px; font-size:11px; color:#8a8f82; text-align:center; line-height:1.6; }
  @media print { body { background:#fff; padding:0; } .receipt { box-shadow:none; border-radius:0; width:100%; } }
</style>
</head>
<body>
<div class="receipt">
  <div class="header">
    <h1>TerraLedger</h1>
    <p>Official Property Tax Receipt</p>
    <div class="badge">✓ PAID</div>
  </div>
  <div class="body">
    <div class="receipt-no">Receipt No: ${p.receipt_number}</div>
    <div class="amount-box">
      <div class="lbl">Amount Paid</div>
      <div class="val">${fmt(p.amount)}</div>
    </div>
    <div class="row"><span class="label">Property UID</span><span class="value mono">${p.property?.uid || '—'}</span></div>
    <div class="row"><span class="label">Address</span><span class="value">${p.property?.address || '—'}</span></div>
    <div class="row"><span class="label">Fiscal Year</span><span class="value mono">${p.fiscal_year}</span></div>
    <div class="row"><span class="label">Payment Date</span><span class="value">${p.paid_at || '—'}</span></div>
    <div class="row"><span class="label">Status</span><span class="value" style="color:#22a559">Paid in full</span></div>
  </div>
  <div class="footer">
    This is a computer-generated receipt and does not require a signature.<br/>
    TerraLedger Land Registry System · Government of India
  </div>
</div>
<script>window.onload = () => window.print();</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  window.open(url, '_blank');
}

function CitizenReceipts() {
  const { data, loading } = window.useApi('/api/citizen/receipts', null);
  const [tab, setTab]       = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [paying, setPaying] = React.useState(null);
  const [localPaid, setLocalPaid] = React.useState({});
  const { toast, Toasts }   = window.useToast();

  const payNow = async (payment) => {
    setPaying(payment.id);
    try {
      const r = await window.apiFetch(`/api/citizen/taxes/${payment.id}/pay`, { method: 'POST' });
      const d = await r.json();
      if (d.success) {
        setLocalPaid(prev => ({ ...prev, [payment.id]: { receipt_number: d.receipt_number, paid_at: d.paid_at } }));
        toast(`Payment successful — Receipt ${d.receipt_number}`, 'success');
      } else {
        toast(d.message || 'Payment failed', 'error');
      }
    } catch {
      toast('Network error — please retry', 'error');
    }
    setPaying(null);
  };

  if (loading || !data) return <div className="p-8">Loading...</div>;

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
            <button onClick={() => setTab('due')}
                    className="btn btn-primary text-[12.5px] px-4 py-2">
              <Icon name="CreditCard" size={13}/> View dues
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
                {filtered.map(p => {
                  const paid = localPaid[p.id];
                  const isPaid = p.status === 'paid' || !!paid;
                  const receiptNo = paid?.receipt_number || p.receipt_number;
                  const paidAt = paid?.paid_at || p.paid_at;
                  const enriched = paid ? { ...p, receipt_number: receiptNo, paid_at: paidAt } : p;
                  return (
                    <tr key={p.id}>
                      <td className="font-mono text-[12.5px] font-semibold text-ink-900">{receiptNo || '—'}</td>
                      <td>
                        <div className="text-[13px] text-ink-900 font-medium truncate max-w-[140px]">{p.property?.address || '—'}</div>
                        <div className="font-mono text-[10.5px] text-ink-400">{p.property?.uid || '—'}</div>
                      </td>
                      <td className="text-[13px] text-ink-700 font-medium">{p.fiscal_year}</td>
                      <td className="font-mono text-[13px] font-bold text-ink-900">{fmt(p.amount)}</td>
                      <td className="text-[12.5px] text-ink-500">{paidAt || <span className="text-rose-600 font-medium">Unpaid</span>}</td>
                      <td><StatusBadge status={isPaid ? 'paid' : 'due'}/></td>
                      <td className="text-right">
                        {isPaid ? (
                          <button onClick={() => printReceipt(enriched, fmt)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-ink-600 hover:text-ink-900 hover:bg-ink-50 transition-colors"
                                  style={{border:'1px solid var(--line)'}}>
                            <Icon name="Download" size={12}/> Receipt
                          </button>
                        ) : (
                          <button onClick={() => payNow(p)} disabled={paying === p.id}
                                  className="btn btn-primary text-[12px] px-3 py-1.5">
                            {paying === p.id
                              ? <><Icon name="Loader" size={12} style={{animation:'spin 1s linear infinite'}}/> Paying…</>
                              : <><Icon name="CreditCard" size={12}/> Pay</>}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </PortalFrame>
  );
}

window.CitizenReceipts = CitizenReceipts;
