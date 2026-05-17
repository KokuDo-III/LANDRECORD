import React from 'react';

const DEFAULT_FORM = {
  property:  '',
  date:      '',
  duration:  '48 hours',
  reserve:   '',
  startBid:  '',
  increment: '₹25,000',
  notify:    true,
};

function AdminAuction() {
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi("/api/admin/auctions", null);
  const [modal, setModal]           = React.useState(false);
  const [auctionTab, setAuctionTab] = React.useState('All');
  const [auctionSearch, setAuctionSearch] = React.useState('');
  const btnRef = React.useRef(null);
  const [popPos, setPopPos]         = React.useState({ top: 0, right: 0 });
  const [form, setForm]             = React.useState(DEFAULT_FORM);
  const [errors, setErrors]         = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);

  const setField = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(p => ({ ...p, [k]: null }));
  };

  const openModal = () => {
    if (btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setPopPos({ top: r.bottom + 8, right: window.innerWidth - r.right });
    }
    setForm(DEFAULT_FORM);
    setErrors({});
    setModal(true);
  };

  const handleCancel = () => {
    setForm(DEFAULT_FORM);
    setErrors({});
    setModal(false);
  };

  const handleCreate = async () => {
    const errs = {};
    if (!form.property.trim())  errs.property  = 'Select a property';
    if (!form.date.trim())      errs.date      = 'Required';
    if (!form.duration.trim())  errs.duration  = 'Required';
    if (!form.reserve.trim())   errs.reserve   = 'Required';
    if (!form.startBid.trim())  errs.startBid  = 'Required';
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    await new Promise(r => setTimeout(r, 900));
    setSubmitting(false);
    setModal(false);
    toast(`Auction scheduled — ${form.property.split('—')[0].trim()} goes live in 24h`);
  };

  if (loading || !data) return <div className="p-8">Loading...</div>;

  const allAuctions = data.auctions || [];
  const stats       = data.stats || {};
  const liveAuction = allAuctions.find(a => a.status === 'active') || null;
  const auctions = allAuctions.filter(a => {
    const matchTab = auctionTab === 'All' || a.status?.toLowerCase() === auctionTab.toLowerCase();
    const q = auctionSearch.toLowerCase();
    return matchTab && (!q || a.uid?.toLowerCase().includes(q) || a.owner?.toLowerCase().includes(q));
  });

  return (
    <PortalFrame portal="admin" activeKey="auctions" crumbs={['Operations','Auction Management']}>
      <Toasts/>
      <PageHeader
        eyebrow="Recovery of dues"
        title={<>Auction <span className="display-italic">management</span></>}
        subtitle={`Delinquent properties scheduled for public auction · ${stats.active || 0} active · ${stats.completed || 0} closed`}
        action={
          <div className="flex gap-2.5">
            <button onClick={() => { window.downloadCSV('auction_manifest.csv', allAuctions.map(a=>({uid:a.uid,owner:a.owner,due:a.due,reserve:a.reserve,date:a.date,bids:a.bids,status:a.status}))); toast('Auction manifest downloaded'); }} className="btn"><Icon name="FileSpreadsheet" size={14}/> Download manifest</button>
            <button ref={btnRef} onClick={openModal} className="btn btn-primary"><Icon name="Gavel" size={14}/> Schedule auction</button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        {/* KPI strip */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { i:'Gavel',         c:'#c97a14', l:'Active auctions',    v: stats.active    ?? '—', s:`${stats.completed || 0} closed total` },
            { i:'Hammer',        c:'#2b6dd0', l:'Total bids placed',  v: stats.totalBids ?? '—', s:'across all auctions' },
            { i:'IndianRupee',   c:'#22a559', l:'Total unpaid dues',  v: stats.totalDue  ?? '—', s:'outstanding across all properties' },
            { i:'CheckCircle2',  c:'#22a559', l:'Auctions completed', v: stats.completed ?? '—', s:'resolved via auction' },
          ].map((k,i)=>(
            <div key={i} className="card p-4 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{background:`${k.c}1f`, color:k.c}}>
                <Icon name={k.i} size={18}/>
              </div>
              <div>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{k.l}</div>
                <div className="display text-[28px] text-ink-900 leading-tight">{k.v}</div>
                <div className="text-[11px] text-ink-500 mt-0.5">{k.s}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Featured auction card */}
        {liveAuction ? (
          <div className="panel overflow-hidden grid grid-cols-1 lg:grid-cols-3">
            <div className="relative lg:col-span-1 min-h-[300px]">
              <Aerial variant={2} parcel={true} className="absolute inset-0"/>
              <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.50)'}}/>
              <div className="absolute top-5 left-5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                      style={{background:'var(--red)', color:'#fff'}}>
                  <span className="dot" style={{background:'#fff'}}/> ACTIVE
                </span>
              </div>
              <div className="absolute bottom-5 left-5 right-5">
                <div className="font-mono text-[11px] text-white/80">{liveAuction.uid}</div>
                <div className="display text-[22px] text-white leading-tight mt-1">{liveAuction.address}</div>
                <div className="text-[12px] text-white/80 mt-1">{liveAuction.area_sqft ? liveAuction.area_sqft + ' sq.ft · ' : ''}{liveAuction.zone}</div>
              </div>
            </div>
            <div className="lg:col-span-2 p-7">
              <div className="text-[13px] text-ink-500 mb-4">Owner: <span className="text-ink-900 font-medium">{liveAuction.owner}</span> · Scheduled: <span className="font-mono text-ink-900">{liveAuction.date}</span></div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { l:'Tax due',      v: liveAuction.due,     accent:'#b53224', bg:'var(--red-soft)' },
                  { l:'Reserve price',v: liveAuction.reserve, accent:'var(--ink)', bg:'var(--surface)' },
                  { l:'Bids placed',  v: liveAuction.bids,    accent:'#2b6dd0', bg:'#dde9fb' },
                ].map((f,i)=>(
                  <div key={i} className="p-4 rounded-xl" style={{background:f.bg, border:'1px solid var(--line)'}}>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{f.l}</div>
                    <div className="font-mono text-[20px] font-semibold mt-1.5" style={{color:f.accent}}>{f.v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-5 p-4 rounded-xl" style={{background:'var(--amber-soft)', border:'1px solid #f5ddb0'}}>
                <div className="text-[12px] text-ink-700">
                  <Icon name="Info" size={13} style={{display:'inline', marginRight:6, color:'#c97a14'}}/>
                  This auction is active. Contact the registry office to update bid information or close the auction.
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="panel flex flex-col items-center py-14 gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)'}}>
              <Icon name="Gavel" size={24} className="text-ink-400"/>
            </div>
            <div className="text-center">
              <div className="text-[15px] font-semibold text-ink-900">No active auctions</div>
              <div className="text-[13px] text-ink-400 mt-1">Schedule an auction using the button above.</div>
            </div>
          </div>
        )}

        {/* Auction table */}
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'var(--line)'}}>
            <div className="flex items-center gap-2">
              {['All','Active','Scheduled','Completed'].map(t=>(
                <button key={t} onClick={()=>setAuctionTab(t)} className="px-3 py-1.5 rounded-full text-[12.5px] font-medium"
                        style={auctionTab===t?{background:'var(--ink)', color:'#fbf9f0'}:{color:'var(--ink-2)'}}>{t}</button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <input className="input-field pl-9 text-[12.5px] py-2" placeholder="Search property…"
                       value={auctionSearch} onChange={e=>setAuctionSearch(e.target.value)}/>
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={13}/></span>
              </div>
            </div>
          </div>
          <table className="tl-table">
            <thead>
              <tr>
                <th>Property UID</th>
                <th>Defaulted owner</th>
                <th>Tax due</th>
                <th>Reserve</th>
                <th>Auction date</th>
                <th>Bids</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {auctions.map(a=>(
                <tr key={a.uid}>
                  <td className="font-mono text-[12.5px] text-ink-900">{a.uid}</td>
                  <td className="text-ink-900">{a.owner}</td>
                  <td className="font-mono text-[13px] font-semibold text-rose-600">{a.due}</td>
                  <td className="font-mono text-[12.5px] text-ink-900">{a.reserve}</td>
                  <td className="font-mono text-[12.5px] text-ink-700">{a.date}</td>
                  <td className="font-mono text-[12.5px] text-ink-900">{a.bids}</td>
                  <td><StatusBadge status={a.status}/></td>
                  <td className="text-right">
                    <button className="text-ink-500 hover:text-ink-900"><Icon name="MoreHorizontal" size={14}/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule popover — anchored below the button */}
      {modal && (
        <>
          <div className="fixed inset-0 z-40" onClick={handleCancel}/>
          <div className="fixed z-50 w-[480px] rounded-2xl overflow-hidden"
               style={{top: popPos.top, right: popPos.right, background:'var(--surface)', border:'1px solid var(--line)', boxShadow:'0 8px 32px -8px rgba(14,24,18,0.22), 0 2px 8px rgba(14,24,18,0.08)'}}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'var(--line)'}}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--ink)', color:'#fbf9f0'}}>
                  <Icon name="Gavel" size={16}/>
                </div>
                <div>
                  <div className="display text-[20px] text-ink-900 leading-none">Schedule new auction</div>
                  <div className="text-[11.5px] text-ink-500 mt-1">Public auction will be listed on the citizen portal</div>
                </div>
              </div>
              <button onClick={handleCancel} className="w-8 h-8 rounded-full flex items-center justify-center text-ink-700 hover:text-ink-900" style={{border:'1px solid var(--line-2)'}}><Icon name="X" size={13}/></button>
            </div>

            {/* Form */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Property */}
              <div>
                <label className="text-[12px] font-medium text-ink-700">Defaulted property</label>
                <div className="relative mt-1.5">
                  <input className={`input-field pl-10 pr-9 ${errors.property ? 'border-red-400' : ''}`}
                         value={form.property} onChange={e => setField('property', e.target.value)}/>
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Home" size={14}/></span>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="ChevronDown" size={14}/></span>
                </div>
                {errors.property && <p className="text-[11px] text-red-500 mt-1">{errors.property}</p>}
              </div>

              <div className="p-3 rounded-xl flex items-start gap-2.5" style={{background:'var(--red-soft)'}}>
                <Icon name="AlertCircle" size={14} className="mt-0.5" style={{color:'#b53224'}}/>
                <div className="text-[12px] text-ink-900 leading-relaxed">Outstanding tax: <span className="font-mono font-semibold">₹2,84,000</span> overdue by 187 days. Property has been suspended.</div>
              </div>

              {/* Date + Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-medium text-ink-700">Auction date</label>
                  <div className="relative mt-1.5">
                    <input className={`input-field pl-9 ${errors.date ? 'border-red-400' : ''}`}
                           value={form.date} onChange={e => setField('date', e.target.value)}/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Calendar" size={14}/></span>
                  </div>
                  {errors.date && <p className="text-[11px] text-red-500 mt-1">{errors.date}</p>}
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-700">Duration</label>
                  <div className="relative mt-1.5">
                    <input className={`input-field pl-9 ${errors.duration ? 'border-red-400' : ''}`}
                           value={form.duration} onChange={e => setField('duration', e.target.value)}/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Clock" size={14}/></span>
                  </div>
                  {errors.duration && <p className="text-[11px] text-red-500 mt-1">{errors.duration}</p>}
                </div>

                {/* Reserve + Starting bid */}
                <div>
                  <label className="text-[12px] font-medium text-ink-700">Reserve price</label>
                  <div className="relative mt-1.5">
                    <input className={`input-field pl-8 font-mono ${errors.reserve ? 'border-red-400' : ''}`}
                           value={form.reserve} onChange={e => setField('reserve', e.target.value)}/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 font-mono text-[13px]">₹</span>
                  </div>
                  {errors.reserve && <p className="text-[11px] text-red-500 mt-1">{errors.reserve}</p>}
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink-700">Starting bid</label>
                  <div className="relative mt-1.5">
                    <input className={`input-field pl-8 font-mono ${errors.startBid ? 'border-red-400' : ''}`}
                           value={form.startBid} onChange={e => setField('startBid', e.target.value)}/>
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500 font-mono text-[13px]">₹</span>
                  </div>
                  {errors.startBid && <p className="text-[11px] text-red-500 mt-1">{errors.startBid}</p>}
                </div>
              </div>

              {/* Bid increment */}
              <div>
                <label className="text-[12px] font-medium text-ink-700">Bid increment</label>
                <div className="flex gap-2 mt-1.5">
                  {['₹10,000','₹25,000','₹50,000','₹1,00,000'].map(v => (
                    <button key={v} onClick={() => setField('increment', v)}
                            className="flex-1 py-2 rounded-full text-[12.5px] font-mono transition-colors"
                            style={form.increment === v
                              ? {background:'var(--ink)', color:'#fbf9f0', border:'1px solid var(--ink)'}
                              : {background:'var(--surface)', color:'var(--ink-2)', border:'1px solid var(--line-2)'}}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notify checkbox */}
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.notify} onChange={e => setField('notify', e.target.checked)}
                       className="mt-0.5 accent-leaf-500"/>
                <span className="text-[12px] text-ink-700">Notify the defaulted owner via SMS and email immediately</span>
              </label>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t flex justify-between items-center" style={{borderColor:'var(--line)', background:'var(--surface-warm)'}}>
              <div className="text-[11.5px] text-ink-500">Listing fee: <span className="font-mono text-ink-900">₹2,500</span></div>
              <div className="flex gap-2.5">
                <button onClick={handleCancel} className="btn" disabled={submitting}>Cancel</button>
                <button onClick={handleCreate} disabled={submitting} className="btn btn-primary"
                        style={submitting ? {opacity: 0.7, pointerEvents: 'none'} : {}}>
                  {submitting
                    ? <><Icon name="Loader" size={14} className="animate-spin"/> Scheduling…</>
                    : <><Icon name="Gavel" size={14}/> Create listing</>}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.AdminAuction = AdminAuction;
