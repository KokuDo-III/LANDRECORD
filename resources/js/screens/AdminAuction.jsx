import React from 'react';

const DEFAULT_FORM = {
  property:  'BLR/SR/4810 — 42, Indiranagar 100ft Road',
  date:      '28 May 2026, 11:00',
  duration:  '48 hours',
  reserve:   '62,00,000',
  startBid:  '55,00,000',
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
        subtitle="Delinquent properties scheduled for public auction · 5 active · 23 closed YTD."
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
            { i:'Gavel',         c:'#c97a14', l:'Active auctions',    v:'5',         s:'1 closing today' },
            { i:'Hammer',        c:'#2b6dd0', l:'Total bids',         v:'129',       s:'+34 this week' },
            { i:'IndianRupee',   c:'#22a559', l:'Recovered YTD',      v:'₹4.18 Cr',  s:'from 23 sales' },
            { i:'AlertTriangle', c:'#b53224', l:'Pending recoveries', v:'₹16.2 Cr',  s:'across 412 props' },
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

        {/* Live auction feature card */}
        <div className="panel overflow-hidden grid grid-cols-1 lg:grid-cols-3">
          {/* Aerial side */}
          <div className="relative lg:col-span-1 min-h-[360px]">
            <Aerial variant={2} parcel={true} className="absolute inset-0"/>
            <div className="absolute inset-0" style={{background:'rgba(14,24,18,0.50)'}}/>
            <div className="absolute top-5 left-5 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
                    style={{background:'var(--red)', color:'#fff'}}>
                <span className="dot" style={{background:'#fff', boxShadow:'0 0 6px #fff'}}/> LIVE
              </span>
              <span className="font-mono text-[11.5px] text-white/90">Lot A-2026-014</span>
            </div>
            <div className="absolute bottom-5 left-5 right-5">
              <div className="font-mono text-[11px] text-white/80">BLR/SR/4810</div>
              <div className="display text-[28px] text-white leading-tight mt-1">42, Indiranagar<br/>100<span className="display-italic">ft</span> Road</div>
              <div className="text-[12px] text-white/85 mt-2">2,140 sq.ft · Commercial · Zone 04</div>
            </div>
          </div>

          {/* Bidding side */}
          <div className="lg:col-span-2 p-7">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-[12.5px] text-ink-700">
                <Icon name="Clock" size={13}/> Closing in
                <span className="font-mono text-ink-900 px-2 py-0.5 rounded-md" style={{background:'var(--amber-soft)'}}>02:14:32</span>
              </div>
              <div className="flex items-center gap-2 text-[11.5px] text-ink-500">
                <span className="inline-flex items-center gap-1.5"><Icon name="Users" size={12}/> 28 watching</span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3 mt-5">
              <div className="p-3.5 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Tax due</div>
                <div className="font-mono text-[18px] font-semibold text-rose-600 mt-1.5">₹2,84,000</div>
              </div>
              <div className="p-3.5 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Reserve</div>
                <div className="font-mono text-[18px] font-semibold text-ink-900 mt-1.5">₹62.0 L</div>
              </div>
              <div className="p-3.5 rounded-xl" style={{background:'var(--leaf-50)', border:'1px solid #cae6d2'}}>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Current bid</div>
                <div className="font-mono text-[18px] font-semibold text-leaf-500 mt-1.5">₹68.4 L</div>
              </div>
              <div className="p-3.5 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Bids</div>
                <div className="font-mono text-[18px] font-semibold text-ink-900 mt-1.5">14</div>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-[10.5px] uppercase tracking-wider text-ink-500">Bid history</div>
                <div className="text-[10.5px] font-mono text-ink-500">last 14 bids</div>
              </div>
              <div className="flex items-end gap-1 h-12">
                {[42,45,48,50,52,55,58,60,62,63,64,65,66,68].map((v,i)=>(
                  <div key={i} className="flex-1 rounded-sm" style={{height:`${(v-40)*3}%`, background:'#22a559', minHeight:8}}/>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-5">
              <div>
                <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-2">Top bidders</div>
                <div className="space-y-2">
                  {[
                    { n:'Bidder #B-4719', b:'₹68.4 L', t:'12s ago', hi:true },
                    { n:'Bidder #B-2841', b:'₹66.0 L', t:'1m ago' },
                    { n:'Bidder #B-0918', b:'₹65.0 L', t:'2m ago' },
                  ].map((b,i)=>(
                    <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl"
                         style={b.hi?{background:'var(--leaf-50)', border:'1px solid #cae6d2'}:{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-bold"
                           style={{background: b.hi?'#22a559':'var(--ink)', color:'#fff'}}>{i+1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-mono text-ink-900">{b.n}</div>
                        <div className="text-[10.5px] text-ink-500">{b.t}</div>
                      </div>
                      <div className={`font-mono text-[13px] font-semibold ${b.hi?'text-leaf-500':'text-ink-900'}`}>{b.b}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col">
                <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-2">Quick actions</div>
                <div className="space-y-2 flex-1">
                  <button onClick={() => toast('Live monitoring panel opened in new window', 'info')} className="btn w-full justify-start text-[12.5px]"><Icon name="Eye" size={13}/> Monitor live</button>
                  <button onClick={() => toast('Sale deed PDF loading…', 'info')} className="btn w-full justify-start text-[12.5px]"><Icon name="FileText" size={13}/> View deed</button>
                  <button onClick={() => toast('SMS + email sent to property owner')} className="btn w-full justify-start text-[12.5px]"><Icon name="Bell" size={13}/> Notify owner</button>
                </div>
                <button onClick={() => { if(window.confirm('Force close this auction? This action cannot be undone.')) toast('Auction force-closed — highest bidder notified', 'error'); }} className="btn btn-primary w-full justify-center mt-3"><Icon name="Hammer" size={14}/> Force close</button>
              </div>
            </div>
          </div>
        </div>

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
              <button onClick={() => toast('Advanced filters — coming in v2.5', 'info')} className="btn text-[12px]"><Icon name="Filter" size={13}/> Filters</button>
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
