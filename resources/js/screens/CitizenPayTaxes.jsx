import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function CitizenPayTaxes() {
  const [payments, setPayments] = React.useState(null);
  const [totalDue, setTotalDue] = React.useState(0);
  const [dueCount, setDueCount] = React.useState(0);
  const [loading, setLoading]   = React.useState(true);
  const [paying, setPaying]     = React.useState(null);   // { id, amount, address, year }
  const [payStep, setPayStep]   = React.useState(0);      // 0=confirm, 1=processing, 2=done
  const [paidResult, setPaidResult] = React.useState(null);
  const [paid, setPaid]         = React.useState({});     // id → { receipt, date }
  const { toast, Toasts }       = window.useToast();

  React.useEffect(() => {
    const token = localStorage.getItem('tl_token');
    fetch('/api/citizen/taxes', { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
      .then(r => r.json())
      .then(d => {
        setPayments(d.payments);
        setTotalDue(d.totalDue);
        setDueCount(d.dueCount);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !payments) return (
    <PortalFrame portal="citizen" activeKey="taxes" crumbs={['Citizen', 'Pay Taxes']}>
      <div className="px-8 py-10 space-y-4 animate-pulse">
        {[0,1,2].map(i => <div key={i} className="card h-24" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

  const effectiveDue = payments.filter(p => p.status === 'due' && !paid[p.id]);
  const effectivePaid = payments.filter(p => p.status === 'paid' || paid[p.id]);
  const remainingDue = effectiveDue.reduce((s, p) => s + p.amount, 0);

  const openPay = (p) => {
    setPaying(p);
    setPayStep(0);
    setPaidResult(null);
  };

  const confirmPay = async () => {
    setPayStep(1);
    const token = localStorage.getItem('tl_token');
    try {
      const res = await fetch(`/api/citizen/taxes/${paying.id}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Payment failed');
      setPaid(prev => ({ ...prev, [paying.id]: { receipt: json.receipt_number, date: json.paid_at } }));
      setPaidResult(json);
      setPayStep(2);
      setDueCount(c => Math.max(0, c - 1));
      setTotalDue(t => Math.max(0, t - paying.amount));
    } catch (err) {
      toast('Payment failed: ' + err.message);
      setPaying(null);
    }
  };

  const payAll = async () => {
    for (const p of effectiveDue) {
      await openPaySilent(p);
    }
  };

  const openPaySilent = async (p) => {
    const token = localStorage.getItem('tl_token');
    try {
      const res = await fetch(`/api/citizen/taxes/${p.id}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (res.ok) {
        setPaid(prev => ({ ...prev, [p.id]: { receipt: json.receipt_number, date: json.paid_at } }));
        setDueCount(c => Math.max(0, c - 1));
        setTotalDue(t => Math.max(0, t - p.amount));
      }
    } catch {}
  };

  return (
    <PortalFrame portal="citizen" activeKey="taxes" crumbs={['Citizen', 'Pay Taxes']}>
      <Toasts/>
      <PageHeader
        eyebrow="Tax payments"
        title={<>Pay your <span className="display-italic">property taxes</span></>}
        subtitle="Clear outstanding dues across all your registered properties."
      />

      <div className="px-8 pb-10 space-y-6">

        {/* Summary strip */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { label: 'Properties',      value: String([...new Set(payments.map(p => p.property?.uid))].length), color:'#2b6dd0', icon:'Home' },
            { label: 'Outstanding',     value: fmt(remainingDue),  color: remainingDue > 0 ? '#b53224' : '#22a559', icon:'AlertCircle' },
            { label: 'Dues remaining',  value: String(effectiveDue.length), color: effectiveDue.length > 0 ? '#c97a14' : '#22a559', icon:'Clock' },
          ].map((s, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 rounded-t-[18px]" style={{background: s.color}}/>
              <div className="p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`, color: s.color}}>
                  <Icon name={s.icon} size={20}/>
                </div>
                <div>
                  <div className="display text-[26px] leading-none" style={{color: s.color}}>{s.value}</div>
                  <div className="text-[12.5px] text-ink-500 mt-1">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Outstanding dues section */}
        {effectiveDue.length > 0 && (
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b" style={{borderColor:'var(--line)'}}>
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">Outstanding dues</h3>
                <div className="text-[12px] text-ink-400 mt-1.5">{effectiveDue.length} payment{effectiveDue.length > 1 ? 's' : ''} pending · {fmt(remainingDue)} total</div>
              </div>
              {effectiveDue.length > 1 && (
                <button onClick={() => {
                  if (window.confirm(`Pay all ${effectiveDue.length} dues totalling ${fmt(remainingDue)}?`)) {
                    effectiveDue.forEach(p => openPaySilent(p));
                    toast('All dues paid successfully');
                  }
                }} className="btn btn-primary">
                  <Icon name="CreditCard" size={14}/> Pay all {fmt(remainingDue)}
                </button>
              )}
            </div>
            <div className="divide-y" style={{borderColor:'var(--line)'}}>
              {effectiveDue.map(p => (
                <div key={p.id} className="flex items-center gap-4 px-6 py-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                       style={{background:'var(--red-soft)', color:'var(--red)'}}>
                    <Icon name="Home" size={18}/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-semibold text-ink-900 truncate">{p.property?.address || '—'}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-[11px] text-ink-400">{p.property?.uid}</span>
                      <span className="text-ink-300">·</span>
                      <span className="text-[11.5px] text-ink-500">FY {p.fiscal_year}</span>
                    </div>
                  </div>
                  <div className="text-right mr-4">
                    <div className="display text-[22px] leading-none" style={{color:'var(--red)'}}>{fmt(p.amount)}</div>
                    <div className="text-[10.5px] text-ink-400 mt-0.5">Due now</div>
                  </div>
                  <button onClick={() => openPay(p)} className="btn btn-primary px-5 py-2.5 shrink-0">
                    <Icon name="CreditCard" size={14}/> Pay
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {effectiveDue.length === 0 && (
          <div className="panel flex flex-col items-center py-14 gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{background:'var(--leaf-soft)'}}>
              <Icon name="CheckCircle2" size={28} style={{color:'#22a559'}}/>
            </div>
            <div className="text-center">
              <div className="text-[17px] font-semibold text-ink-900">All clear!</div>
              <div className="text-[13px] text-ink-400 mt-1">No outstanding tax dues on your properties.</div>
            </div>
          </div>
        )}

        {/* Payment history */}
        {effectivePaid.length > 0 && (
          <div className="panel overflow-hidden">
            <div className="px-6 pt-5 pb-4 border-b" style={{borderColor:'var(--line)'}}>
              <h3 className="display text-[20px] text-ink-900 leading-none">Payment history</h3>
              <div className="text-[12px] text-ink-400 mt-1.5">{effectivePaid.length} paid record{effectivePaid.length > 1 ? 's' : ''}</div>
            </div>
            <table className="tl-table">
              <thead>
                <tr><th>Property</th><th>Fiscal Year</th><th>Amount</th><th>Receipt No.</th><th>Paid On</th><th></th></tr>
              </thead>
              <tbody>
                {effectivePaid.map(p => {
                  const local = paid[p.id];
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="text-[13px] font-medium text-ink-900 truncate max-w-[150px]">{p.property?.address || '—'}</div>
                        <div className="font-mono text-[10.5px] text-ink-400">{p.property?.uid}</div>
                      </td>
                      <td className="text-[13px] text-ink-700">{p.fiscal_year}</td>
                      <td className="font-mono text-[13px] font-bold text-ink-900">{fmt(p.amount)}</td>
                      <td className="font-mono text-[12px] text-ink-600">{local?.receipt || p.receipt_number}</td>
                      <td className="text-[12.5px] text-ink-500">{local?.date || p.paid_at}</td>
                      <td className="text-right">
                        <button onClick={() => toast(`Downloading receipt ${local?.receipt || p.receipt_number}…`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-ink-600 hover:text-ink-900 hover:bg-ink-50 transition-colors"
                                style={{border:'1px solid var(--line)'}}>
                          <Icon name="Download" size={12}/> Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment modal */}
      {paying && (
        <>
          <div className="fixed inset-0 z-50" style={{background:'rgba(14,24,18,0.5)', backdropFilter:'blur(4px)'}}
               onClick={() => payStep < 1 && setPaying(null)}/>
          <div className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] rounded-3xl overflow-hidden"
               style={{background:'var(--surface)', border:'1px solid var(--line)', boxShadow:'0 40px 80px -20px rgba(14,24,18,0.4)'}}>

            {payStep === 2 ? (
              /* Success state */
              <div className="p-8 flex flex-col items-center text-center gap-5">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                     style={{background:'var(--leaf-soft)', color:'#22a559'}}>
                  <Icon name="CheckCircle2" size={30}/>
                </div>
                <div>
                  <div className="text-[20px] font-semibold text-ink-900">Payment successful!</div>
                  <div className="text-[13.5px] text-ink-500 mt-1.5 leading-relaxed">
                    {fmt(paying.amount)} paid for<br/>
                    <span className="font-medium text-ink-900">{paying.property?.address}</span> · FY {paying.fiscal_year}
                  </div>
                </div>
                <div className="w-full p-4 rounded-2xl" style={{background:'var(--bg)'}}>
                  <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Receipt number</div>
                  <div className="font-mono text-[15px] font-bold text-ink-900">{paidResult?.receipt_number}</div>
                </div>
                <button onClick={() => { setPaying(null); toast('Receipt saved'); }} className="btn btn-primary w-full justify-center">
                  <Icon name="Check" size={14}/> Done
                </button>
              </div>
            ) : (
              /* Confirm / processing state */
              <>
                <div className="flex items-center justify-between px-6 py-5 border-b" style={{borderColor:'var(--line)'}}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--ink)', color:'#fbf9f0'}}>
                      <Icon name="CreditCard" size={16}/>
                    </div>
                    <div>
                      <div className="text-[16px] font-semibold text-ink-900">Confirm payment</div>
                      <div className="text-[11.5px] text-ink-400 mt-0.5">Secure UPI / net banking gateway</div>
                    </div>
                  </div>
                  {payStep === 0 && (
                    <button onClick={() => setPaying(null)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                            style={{border:'1px solid var(--line-2)'}}>
                      <Icon name="X" size={13}/>
                    </button>
                  )}
                </div>

                <div className="p-6 space-y-4">
                  <div className="p-4 rounded-2xl space-y-3" style={{background:'var(--bg)'}}>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-ink-500">Property</span>
                      <span className="font-medium text-ink-900 text-right max-w-[200px] truncate">{paying.property?.address}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-ink-500">UID</span>
                      <span className="font-mono text-ink-700">{paying.property?.uid}</span>
                    </div>
                    <div className="flex justify-between text-[13px]">
                      <span className="text-ink-500">Fiscal year</span>
                      <span className="font-medium text-ink-900">{paying.fiscal_year}</span>
                    </div>
                    <div className="h-px" style={{background:'var(--line)'}}/>
                    <div className="flex justify-between">
                      <span className="text-[14px] font-bold text-ink-900">Total due</span>
                      <span className="display text-[22px] leading-none" style={{color:'var(--red)'}}>{fmt(paying.amount)}</span>
                    </div>
                  </div>

                  {payStep === 1 && (
                    <div className="flex items-center justify-center gap-3 py-2 text-[13px] text-ink-500">
                      <div className="w-5 h-5 border-2 border-ink-300 border-t-ink-900 rounded-full animate-spin"/>
                      Processing payment…
                    </div>
                  )}

                  <div className="flex gap-2.5">
                    <button onClick={() => setPaying(null)} className="btn flex-1 justify-center" disabled={payStep === 1}>
                      Cancel
                    </button>
                    <button onClick={confirmPay} className="btn btn-primary flex-1 justify-center"
                            disabled={payStep === 1} style={{opacity: payStep === 1 ? 0.7 : 1}}>
                      {payStep === 1 ? 'Processing…' : <><Icon name="CreditCard" size={13}/> Pay {fmt(paying.amount)}</>}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.CitizenPayTaxes = CitizenPayTaxes;
