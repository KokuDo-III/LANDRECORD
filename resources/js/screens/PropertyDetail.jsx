import React from 'react';
import { useParams, useNavigate } from "react-router-dom";

function ListingPanel({ property, toast }) {
  const [forSale, setForSale] = React.useState(!!property.for_sale);
  const [note, setNote]       = React.useState(property.sale_note || '');
  const [saving, setSaving]   = React.useState(false);

  const save = async (newForSale) => {
    setSaving(true);
    try {
      const r = await window.apiFetch(`/api/properties/${property.id}/listing`, {
        method: 'PATCH',
        body: JSON.stringify({ for_sale: newForSale, sale_note: note || null }),
      });
      const d = await r.json();
      if (d.success) {
        setForSale(d.for_sale);
        toast(d.for_sale ? 'Property listed on marketplace' : 'Removed from marketplace', d.for_sale ? 'success' : 'info');
      } else {
        toast(d.message || 'Failed to update listing', 'error');
      }
    } catch {
      toast('Network error', 'error');
    }
    setSaving(false);
  };

  if (property.status !== 'clear') {
    return (
      <div className="panel p-6" style={{ background: 'var(--surface-warm)' }}>
        <div className="flex items-center gap-3 mb-2">
          <Icon name="Store" size={16} className="text-ink-400"/>
          <h3 className="display text-[18px] text-ink-900 leading-none">Marketplace</h3>
        </div>
        <div className="text-[12.5px] text-ink-500">Property must be verified before it can be listed.</div>
      </div>
    );
  }

  return (
    <div className="panel p-6" style={{ borderColor: forSale ? '#22a559' : 'var(--line)', background: forSale ? 'var(--leaf-soft)' : 'var(--bg-2)' }}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Icon name="Store" size={16} style={{ color: forSale ? '#22a559' : 'var(--ink-3)' }}/>
          <h3 className="display text-[18px] text-ink-900 leading-none">Marketplace</h3>
        </div>
        <button onClick={() => save(!forSale)} disabled={saving}
                className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                style={{ background: forSale ? '#22a559' : 'var(--line-2)' }}>
          <span className="inline-block h-4 w-4 rounded-full bg-white transition-transform shadow"
                style={{ transform: forSale ? 'translateX(22px)' : 'translateX(2px)' }}/>
        </button>
      </div>

      {/* Officer-locked price — read only */}
      <div className="p-3 rounded-xl mb-3 flex items-center justify-between"
           style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
        <div>
          <div className="text-[10.5px] text-ink-500 uppercase tracking-wider font-semibold">Listing price (officer assessed)</div>
          <div className="font-mono text-[18px] font-bold text-ink-900 mt-0.5">
            ₹{Number(property.estimated_value || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-ink-500 px-2.5 py-1 rounded-full"
             style={{ background: 'var(--line)', color: 'var(--ink-3)' }}>
          <Icon name="Lock" size={11}/> Fixed by officer
        </div>
      </div>

      {/* Optional sale note */}
      <div className="mb-3">
        <label className="text-[10.5px] text-ink-500 uppercase tracking-wider font-semibold block mb-1.5">Sale note (optional)</label>
        <textarea className="input-field w-full text-[12.5px]" rows={2}
                  placeholder="e.g. Ready to move, motivated seller…"
                  value={note} onChange={e => setNote(e.target.value)}/>
      </div>

      {forSale && (
        <button onClick={() => save(true)} disabled={saving}
                className="btn btn-primary w-full justify-center text-[12.5px] mb-3">
          <Icon name="Save" size={13}/> {saving ? 'Saving…' : 'Save note'}
        </button>
      )}

      <div className="text-[11.5px]" style={{ color: forSale ? '#0f3b22' : 'var(--ink-4)' }}>
        {forSale ? 'Visible to buyers in the marketplace.' : 'Toggle on to list this property for sale.'}
      </div>
    </div>
  );
}

function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast, Toasts } = window.useToast();
  const { data, loading } = window.useApi("/api/properties/" + (id || 1), null);
  const fileRef = React.useRef(null);
  if (loading || !data) return <div className="p-8 text-ink-500">Loading...</div>;

  const p = data.property || {};
  const owners = data.owners || [];
  const docs = data.documents || [];
  const taxPayments = data.taxPayments || [];
  const variant = parseInt((p.aerial_variant || 'v1').replace('v', '')) || 1;

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).then(() => toast('Link copied to clipboard'))
      .catch(() => toast('Copy: ' + window.location.href, 'info'));
  };
  const handleKhata = () => {
    window.downloadCSV(`khata_${p.uid}.csv`, [{ uid:p.uid, address:p.address, area:p.area_sqft, zone:p.zone, value:p.estimated_value, status:p.status }]);
    toast('Khata extract downloaded');
  };

  return (
    <PortalFrame portal="citizen" activeKey="properties" crumbs={['Home','My Properties', p.uid || '—']}>
      <Toasts/>
      <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{display:'none'}}
             onChange={e => { if(e.target.files[0]) toast(`"${e.target.files[0].name}" uploaded successfully`); e.target.value=''; }}/>
      <PageHeader
        eyebrow={<><span className="font-mono">{p.uid}</span> · Survey #{p.survey_number || '—'}</>}
        title={<>{p.address || 'Property'}</>}
        subtitle={`${p.city || ''} — registered to your account.`}
        action={
          <div className="flex gap-2.5">
            <button onClick={handleKhata} className="btn"><Icon name="Download" size={14}/> Khata extract</button>
            <button onClick={() => window.open(`/ec/${p.id}`, '_blank')} className="btn"><Icon name="FileCheck" size={14}/> Download EC</button>
            <button onClick={handleShare} className="btn"><Icon name="Share2" size={14}/> Share</button>
            <button onClick={() => navigate('/citizen/mutations/new')} className="btn btn-primary">
              <Icon name="GitPullRequest" size={14}/> Request mutation
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* LEFT 3/5 */}
        <div className="lg:col-span-3 space-y-6">

          {/* Parcel map */}
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">Parcel boundary</h3>
                <div className="text-[12px] text-ink-500 mt-1.5">Cadastral overlay · survey #{p.survey_number}</div>
              </div>
              <div className="flex gap-1.5">
                <button className="btn text-[12px]"><Icon name="Layers" size={12}/> Layers</button>
                <button className="btn text-[12px]"><Icon name="Maximize2" size={12}/> Full map</button>
              </div>
            </div>
            <div className="relative h-[320px] mx-6 mb-6 rounded-2xl overflow-hidden" style={{border:'1px solid var(--line)'}}>
              <Aerial variant={variant} parcel={false} className="absolute inset-0"/>
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 320" preserveAspectRatio="xMidYMid slice">
                <g fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.5)" strokeWidth="1" strokeDasharray="3 3">
                  <path d="M 50 50 L 240 40 L 260 130 L 70 145 Z"/>
                  <path d="M 540 60 L 740 50 L 750 180 L 555 190 Z"/>
                  <path d="M 240 40 L 540 60 L 555 190 L 260 130 Z"/>
                </g>
                <path d="M 260 130 L 555 190 L 565 290 L 280 260 Z"
                      fill="rgba(34,165,89,0.35)" stroke="#22a559" strokeWidth="2.5"/>
                <line x1="0" y1="290" x2="800" y2="295" stroke="rgba(251,249,240,0.6)" strokeWidth="8" strokeLinecap="round"/>
                <circle cx="410" cy="220" r="6" fill="#ffffff" stroke="#0e1812" strokeWidth="2"/>
                <circle cx="410" cy="220" r="14" fill="none" stroke="#ffffff" strokeOpacity="0.7"/>
                <g transform="translate(60,60)">
                  <circle r="16" fill="rgba(255,255,255,0.95)"/>
                  <text textAnchor="middle" y="-3" fontSize="9" fill="#0e1812" fontFamily="Inter" fontWeight="700">N</text>
                  <polygon points="0,-10 -4,3 4,3" fill="#b53224"/>
                </g>
              </svg>
              <div className="absolute top-4 right-4 px-2.5 py-1.5 rounded-full flex items-center gap-2 text-[10.5px] font-mono"
                   style={{background:'rgba(255,255,255,0.95)', color:'#0e1812'}}>
                <span className="dot" style={{background:'#22a559'}}/>
                {p.uid} · {(p.area_sqft||0).toLocaleString()} sq.ft
              </div>
              <div className="absolute bottom-4 right-4 flex gap-1">
                <button className="w-8 h-8 rounded-full flex items-center justify-center" style={{background:'rgba(255,255,255,0.95)', color:'#0e1812'}}><Icon name="Plus" size={13}/></button>
                <button className="w-8 h-8 rounded-full flex items-center justify-center" style={{background:'rgba(255,255,255,0.95)', color:'#0e1812'}}><Icon name="Minus" size={13}/></button>
              </div>
            </div>
          </div>

          {/* Key-value grid */}
          <div className="panel p-7">
            <div className="flex items-center justify-between mb-5">
              <h3 className="display text-[20px] text-ink-900 leading-none">Property details</h3>
              <StatusBadge status={p.status || 'active'}/>
            </div>
            <div className="grid grid-cols-2 gap-y-5 gap-x-10">
              {[
                ['Property UID', <span className="font-mono text-ink-900">{p.uid}</span>],
                ['Survey #',     <span className="font-mono text-ink-900">{p.survey_number || '—'}</span>],
                ['Address',      p.address],
                ['City',         p.city],
                ['Area',         <span><span className="text-ink-900">{(p.area_sqft||0).toLocaleString()}</span> sq.ft</span>],
                ['Land use',     p.land_use],
                ['Zone',         p.zone],
                ['Status',       p.status],
                ['Est. value',   <span className="text-ink-900 font-mono">₹{Number(p.estimated_value||0).toLocaleString('en-IN')}</span>],
                ['Registered',   p.created_at ? new Date(p.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}) : '—'],
              ].map(([k,v],i)=>(
                <div key={i}>
                  <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">{k}</div>
                  <div className="text-[13.5px] mt-1 text-ink-700">{v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Tax history */}
          <div className="panel p-7">
            <div className="flex items-end justify-between mb-4">
              <div>
                <h3 className="display text-[20px] text-ink-900 leading-none">Tax history</h3>
                <div className="text-[12px] text-ink-500 mt-1.5">Year-on-year property tax</div>
              </div>
            </div>
            {taxPayments.length === 0 ? (
              <div className="text-[13px] text-ink-500 py-4">No tax records found.</div>
            ) : (
              <div className="grid gap-3" style={{gridTemplateColumns: `repeat(${Math.min(taxPayments.length, 5)}, 1fr)`}}>
                {taxPayments.map(t => (
                  <div key={t.year} className="p-4 rounded-2xl" style={{
                    background: t.status==='due' ? 'var(--amber-soft)' : 'var(--surface-warm)',
                    border:'1px solid var(--line)'
                  }}>
                    <div className="text-[10.5px] text-ink-500 font-mono">FY {t.year}</div>
                    <div className="font-mono text-[16px] font-semibold mt-1.5 text-ink-900">₹{t.amount}</div>
                    <div className="mt-1"><StatusBadge status={t.status}/></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 2/5 */}
        <div className="lg:col-span-2 space-y-6">

          {/* Ownership history */}
          <div className="panel p-6">
            <h3 className="display text-[20px] text-ink-900 leading-none mb-5">Ownership history</h3>
            <div className="relative">
              <div className="absolute left-[15px] top-2 bottom-2 w-px" style={{background:'var(--line-2)'}}/>
              <div className="space-y-5">
                {owners.map((o,i)=>(
                  <div key={i} className="relative flex gap-3 items-start">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center relative z-10"
                         style={o.current ? {background:'var(--ink)', color:'#fbf9f0'} : {background:'var(--surface)', color:'var(--mute)', border:'1px solid var(--line-2)'}}>
                      <Icon name={o.current?'User':'Clock'} size={13}/>
                    </div>
                    <div className="flex-1 pt-1">
                      <div className="text-[10.5px] uppercase tracking-wider text-ink-500">{o.type}</div>
                      <div className="text-[14px] font-semibold text-ink-900 mt-0.5">{o.name}</div>
                      <div className="text-[11.5px] text-ink-500 font-mono mt-0.5">{o.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Linked documents */}
          <div className="panel p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="display text-[20px] text-ink-900 leading-none">Linked documents</h3>
              <button onClick={() => fileRef.current?.click()} className="btn text-[12px]"><Icon name="Plus" size={12}/> Upload</button>
            </div>
            {docs.length === 0 ? (
              <div className="text-[13px] text-ink-500 py-2">No documents linked yet.</div>
            ) : (
              <div className="space-y-2">
                {docs.map((d,i)=>(
                  <div key={i} className="flex items-center gap-3 p-3 rounded-2xl"
                       style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                    <div className="w-9 h-10 rounded-lg flex items-center justify-center"
                         style={{background:'var(--ink)', color:'#fbf9f0'}}>
                      <Icon name="FileText" size={14}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] font-medium text-ink-900 truncate">{d.name}</div>
                      <div className="text-[11px] text-ink-500 font-mono mt-0.5">{d.size} · {d.date}</div>
                    </div>
                    <StatusBadge status={d.status}/>
                    <button onClick={() => toast(`"${d.name}" download started`)} className="text-ink-500 hover:text-ink-900 p-1"><Icon name="Download" size={14}/></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Marketplace listing */}
          <ListingPanel property={p} toast={toast}/>

          {/* Ledger anchor */}
          <div className="panel p-5" style={{background:'var(--leaf-soft)', borderColor:'#bee0c8'}}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:'#22a559', color:'#fff'}}>
                <Icon name="ShieldCheck" size={18}/>
              </div>
              <div className="flex-1">
                <div className="text-[13.5px] font-semibold text-ink-900">Anchored to ledger</div>
                <div className="text-[11.5px] text-ink-700 mt-1 leading-relaxed">Record state committed to block <span className="font-mono text-ink-900">#1,284,019</span>. Tamper-evident and publicly verifiable.</div>
                <a className="text-[12px] text-ink-900 mt-2 inline-flex items-center gap-1 underline underline-offset-2">View proof <Icon name="ExternalLink" size={11}/></a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}

window.PropertyDetail = PropertyDetail;
