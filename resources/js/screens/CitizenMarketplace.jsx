import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function CitizenMarketplace() {
  const { data, loading }   = window.useApi('/api/marketplace', null);
  const myProps             = window.useApi('/api/properties', null);
  const mutationsData       = window.useApi('/api/citizen/mutations', null);
  const [tab, setTab]       = React.useState('browse');
  const [search, setSearch] = React.useState('');
  const [zone, setZone]     = React.useState('All');
  const [selected, setSelected] = React.useState(null);
  const [listingModal, setListingModal] = React.useState(null);
  const [form, setForm]     = React.useState({ asking_price: '', sale_note: '' });
  const [saving, setSaving]   = React.useState(false);
  const [buying, setBuying]   = React.useState(false);
  const [myListings, setMyListings] = React.useState({});
  const { toast, Toasts }   = window.useToast();

  const storedUser = React.useMemo(() => {
    try { return JSON.parse(localStorage.getItem('tl_user')); } catch { return null; }
  }, []);

  const myRequests = React.useMemo(() => {
    const all = mutationsData?.data?.mutations || [];
    return all.filter(m => m.to === storedUser?.name);
  }, [mutationsData?.data, storedUser]);

  const listings  = data?.listings || [];
  const myProperties = myProps?.data || [];

  const zones = ['All', ...new Set(listings.map(l => l.zone).filter(Boolean))];

  const filtered = listings.filter(l => {
    const q = search.toLowerCase();
    const matchZone = zone === 'All' || l.zone === zone;
    const matchSearch = !q || l.address.toLowerCase().includes(q) || l.uid.toLowerCase().includes(q) || l.city.toLowerCase().includes(q);
    return matchZone && matchSearch;
  });

  const fmt = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });

  const openListing = (prop) => {
    setListingModal(prop);
    setForm({ asking_price: prop.estimated_value || '', sale_note: '' });
  };

  const saveListing = async (forSale) => {
    setSaving(true);
    const token = localStorage.getItem('tl_token');
    try {
      const res = await fetch(`/api/properties/${listingModal.id}/listing`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ for_sale: forSale, asking_price: form.asking_price, sale_note: form.sale_note }),
      });
      if (!res.ok) throw new Error('Failed');
      setMyListings(prev => ({ ...prev, [listingModal.id]: forSale }));
      toast(forSale ? 'Property listed for sale' : 'Listing removed');
      setListingModal(null);
    } catch {
      toast('Something went wrong', 'error');
    } finally {
      setSaving(false);
    }
  };

  const requestTransfer = async (listing) => {
    setBuying(true);
    try {
      const r = await window.apiFetch('/api/citizen/purchase-request', {
        method: 'POST',
        body: JSON.stringify({ property_id: listing.id }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Request failed');
      toast(`Request sent (${d.mutation_id}) — redirected to an officer for review. You'll be notified once approved.`, 'success');
      setSelected(null);
    } catch (e) {
      toast(e.message || 'Could not submit request. Please try again.', 'error');
    } finally {
      setBuying(false);
    }
  };

  if (loading || myProps.loading) return <div className="p-8">Loading...</div>;

  return (
    <PortalFrame portal="citizen" activeKey="marketplace" crumbs={['Citizen', 'Marketplace']}>
      <Toasts/>
      <PageHeader
        eyebrow="Property market"
        title={<>Available <span className="display-italic">listings</span></>}
        subtitle="Properties listed for sale by registered owners. Contact via mutation request to initiate transfer."
        action={
          <div className="flex gap-2.5">
            {myProperties.length > 0 && (
              <button onClick={() => setSelected('my')} className="btn">
                <Icon name="Tag" size={14}/> List my property
              </button>
            )}
            <button onClick={() => setTab(t => t === 'browse' ? 'requests' : 'browse')}
                    className="btn btn-primary">
              <Icon name={tab === 'browse' ? 'ClipboardList' : 'Store'} size={14}/>
              {tab === 'browse' ? `My Requests (${myRequests.length})` : 'Browse listings'}
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* My purchase requests panel */}
        {tab === 'requests' && (
          <div className="panel overflow-hidden">
            <div className="px-6 pt-5 pb-4 border-b" style={{ borderColor: 'var(--line)' }}>
              <div className="display text-[20px] text-ink-900 leading-none">My Purchase Requests</div>
              <div className="text-[12px] text-ink-500 mt-1">Properties you've requested to buy — tracked through the mutation pipeline</div>
            </div>
            {myRequests.length === 0 ? (
              <div className="flex flex-col items-center py-14 gap-3">
                <Icon name="ShoppingBag" size={32} className="text-ink-300"/>
                <div className="text-[13px] text-ink-400">No purchase requests yet — browse listings and click Request.</div>
              </div>
            ) : (
              <table className="tl-table">
                <thead>
                  <tr><th>Mutation</th><th>Property</th><th>Seller</th><th>Stage</th><th>Filed</th><th>Progress</th></tr>
                </thead>
                <tbody>
                  {myRequests.map(m => {
                    const stageColor = { submitted:'#8a8f82', doc:'#2b6dd0', field:'#22a559', legal:'#7a55d6', senior:'#c97a14', approved:'#22a559', rejected:'#b53224' };
                    const pct = m.progress ?? 0;
                    return (
                      <tr key={m.mutId}>
                        <td className="font-mono text-[12.5px] font-semibold text-ink-900">{m.id}</td>
                        <td>
                          <div className="text-[13px] text-ink-900 font-medium truncate max-w-[160px]">{m.property?.address}</div>
                          <div className="font-mono text-[10.5px] text-ink-400">{m.property?.uid}</div>
                        </td>
                        <td className="text-[13px] text-ink-700">{m.from}</td>
                        <td>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{ background: `${stageColor[m.stage] || '#8a8f82'}18`, color: stageColor[m.stage] || '#5a665b' }}>
                            <span className="dot" style={{ background: stageColor[m.stage] || '#8a8f82' }}/>
                            {m.rawStage}
                          </span>
                        </td>
                        <td className="text-[12px] text-ink-500">{m.filed_at}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--line)', minWidth: 80 }}>
                              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: m.stage === 'rejected' ? '#b53224' : '#22a559' }}/>
                            </div>
                            <span className="font-mono text-[11px] text-ink-500">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Filters — only when browsing */}
        {tab === 'browse' && <>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <input className="input-field pl-9 text-[13px]" placeholder="Search address, UID, city…"
                   value={search} onChange={e => setSearch(e.target.value)}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Search" size={14}/></span>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {zones.map(z => (
              <button key={z} onClick={() => setZone(z)}
                      className="px-3 py-1.5 rounded-full text-[12.5px] font-medium transition-all"
                      style={zone===z ? {background:'var(--ink)',color:'#fbf9f0'} : {background:'var(--surface)',border:'1px solid var(--line)',color:'var(--mute)'}}>
                {z}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label:'Active listings', value: listings.length,   color:'#2b6dd0', icon:'Home' },
            { label:'Avg asking price', value: listings.length ? fmt(listings.reduce((s,l)=>s+l.asking_price,0)/listings.length) : '—', color:'#22a559', icon:'IndianRupee' },
            { label:'Zones covered',   value: new Set(listings.map(l=>l.zone)).size, color:'#c97a14', icon:'Map' },
          ].map((s,i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 rounded-t-[18px]" style={{background:s.color}}/>
              <div className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`,color:s.color}}>
                  <Icon name={s.icon} size={16}/>
                </div>
                <div>
                  <div className="display text-[22px] leading-none" style={{color:s.color}}>{s.value}</div>
                  <div className="text-[11.5px] text-ink-500 mt-0.5">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Listings grid */}
        {filtered.length === 0 ? (
          <div className="panel flex flex-col items-center py-16 gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)'}}>
              <Icon name="Home" size={22} className="text-ink-400"/>
            </div>
            <div className="text-center">
              <div className="text-[15px] font-semibold text-ink-900">No listings yet</div>
              <div className="text-[13px] text-ink-400 mt-1">Be the first to list a property for sale.</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(l => (
              <div key={l.id} className="panel overflow-hidden flex flex-col group cursor-pointer hover:shadow-md transition-shadow"
                   onClick={() => setSelected(l)}>
                <div className="h-1.5" style={{background:'linear-gradient(90deg,#22a559,#2b6dd0)'}}/>
                <div className="p-5 flex-1 flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-mono text-[11px] text-ink-400">{l.uid}</div>
                      <div className="text-[14px] font-semibold text-ink-900 mt-0.5 leading-tight">{l.address}</div>
                      <div className="text-[12px] text-ink-400 mt-0.5">{l.city} · {l.zone}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                          style={{background:'var(--leaf-soft)',color:'#0f3b22'}}>
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"/>FOR SALE
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label:'Area', value: l.area_sqft.toLocaleString() + ' sqft' },
                      { label:'Land use', value: l.land_use },
                    ].map(s => (
                      <div key={s.label} className="p-2.5 rounded-xl" style={{background:'var(--bg)'}}>
                        <div className="text-[10px] text-ink-400 font-medium">{s.label}</div>
                        <div className="text-[12.5px] font-semibold text-ink-900 mt-0.5">{s.value}</div>
                      </div>
                    ))}
                  </div>

                  {l.sale_note && (
                    <p className="text-[12px] text-ink-500 leading-relaxed line-clamp-2">{l.sale_note}</p>
                  )}

                  <div className="mt-auto pt-3 border-t flex items-center justify-between" style={{borderColor:'var(--line)'}}>
                    <div>
                      <div className="text-[10.5px] text-ink-400">Asking price</div>
                      <div className="display text-[20px] leading-none" style={{color:'#22a559'}}>{fmt(l.asking_price)}</div>
                    </div>
                    <button onClick={e => { e.stopPropagation(); requestTransfer(l); }} disabled={buying}
                            className="btn btn-primary text-[12px] px-3 py-2">
                      <Icon name="ArrowRightLeft" size={13}/> {buying ? '…' : 'Request'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </> /* end browse tab */}
      </div>

      {/* Listing detail slide-over */}
      {selected && selected !== 'my' && (
        <>
          <div className="fixed inset-0 z-40" style={{background:'rgba(14,24,18,0.4)',backdropFilter:'blur(3px)'}}
               onClick={() => setSelected(null)}/>
          <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] overflow-y-auto flex flex-col"
               style={{background:'var(--bg)',borderLeft:'1px solid var(--line)',boxShadow:'-20px 0 60px rgba(14,24,18,0.15)'}}>
            <div className="flex items-center justify-between px-6 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
              <div>
                <div className="text-[16px] font-semibold text-ink-900">{selected.uid}</div>
                <div className="text-[12px] text-ink-400 mt-0.5">Listed {selected.listed_at}</div>
              </div>
              <button onClick={() => setSelected(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>
            <div className="p-6 space-y-4 flex-1">
              <div className="p-4 rounded-2xl space-y-3" style={{background:'var(--surface)'}}>
                {[
                  ['Address', selected.address],
                  ['City', selected.city],
                  ['Zone', selected.zone],
                  ['Area', selected.area_sqft.toLocaleString() + ' sq ft'],
                  ['Land use', selected.land_use],
                  ['Owner', selected.owner],
                  ['Listed on', selected.listed_at],
                ].map(([k,v]) => (
                  <div key={k} className="flex justify-between text-[13px]">
                    <span className="text-ink-400">{k}</span>
                    <span className="font-medium text-ink-900 text-right max-w-[220px]">{v}</span>
                  </div>
                ))}
              </div>

              {selected.sale_note && (
                <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                  <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-2">Owner's note</div>
                  <p className="text-[13.5px] text-ink-700 leading-relaxed">{selected.sale_note}</p>
                </div>
              )}

              <div className="p-4 rounded-2xl" style={{background:'var(--leaf-soft)'}}>
                <div className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{color:'#0f3b22'}}>Asking price</div>
                <div className="display text-[32px] leading-none" style={{color:'#22a559'}}>{fmt(selected.asking_price)}</div>
                <div className="text-[11.5px] mt-1" style={{color:'#22a55999'}}>
                  Est. value: {fmt(selected.estimated_value)}
                </div>
              </div>

              <div className="p-4 rounded-2xl text-[12.5px] leading-relaxed" style={{background:'var(--amber-soft)',color:'#a85a0c'}}>
                <Icon name="Info" size={13} style={{display:'inline',marginRight:6}}/>
                To acquire this property, file a mutation request through the Mutations section. An officer will verify and approve the transfer.
              </div>
            </div>
            <div className="p-6 border-t shrink-0" style={{borderColor:'var(--line)'}}>
              <button onClick={() => requestTransfer(selected)} disabled={buying}
                      className="btn btn-primary w-full justify-center">
                <Icon name="ArrowRightLeft" size={14}/> {buying ? 'Submitting…' : 'Request transfer via mutation'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* My properties — list for sale */}
      {selected === 'my' && (
        <>
          <div className="fixed inset-0 z-40" style={{background:'rgba(14,24,18,0.4)',backdropFilter:'blur(3px)'}}
               onClick={() => setSelected(null)}/>
          <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] overflow-y-auto flex flex-col"
               style={{background:'var(--bg)',borderLeft:'1px solid var(--line)',boxShadow:'-20px 0 60px rgba(14,24,18,0.15)'}}>
            <div className="flex items-center justify-between px-6 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
              <div className="text-[16px] font-semibold text-ink-900">List a property for sale</div>
              <button onClick={() => setSelected(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>
            <div className="p-6 space-y-3 flex-1">
              <div className="text-[12.5px] text-ink-500 mb-2">Select which property you want to list:</div>
              {myProperties.map(p => {
                const isListed = myListings[p.id] ?? p.for_sale;
                return (
                  <div key={p.id} className="p-4 rounded-2xl flex items-center justify-between gap-3"
                       style={{background:'var(--surface)',border:'1.5px solid var(--line)'}}>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold text-ink-900 truncate">{p.address}</div>
                      <div className="font-mono text-[11px] text-ink-400">{p.uid}</div>
                    </div>
                    {isListed ? (
                      <button onClick={() => openListing(p)}
                              className="text-[12px] font-medium px-3 py-1.5 rounded-xl shrink-0"
                              style={{background:'var(--leaf-soft)',color:'#0f3b22',border:'1px solid #22a55930'}}>
                        Listed ✓
                      </button>
                    ) : (
                      <button onClick={() => openListing(p)}
                              className="btn text-[12px] px-3 py-1.5 shrink-0">
                        <Icon name="Tag" size={12}/> List
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Listing form modal */}
      {listingModal && (
        <>
          <div className="fixed inset-0 z-[60]" style={{background:'rgba(14,24,18,0.5)',backdropFilter:'blur(4px)'}}
               onClick={() => setListingModal(null)}/>
          <div className="fixed z-[60] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[440px] rounded-3xl overflow-hidden"
               style={{background:'var(--surface)',border:'1px solid var(--line)',boxShadow:'0 40px 80px -20px rgba(14,24,18,0.4)'}}>
            <div className="flex items-center justify-between px-6 py-5 border-b" style={{borderColor:'var(--line)'}}>
              <div>
                <div className="text-[16px] font-semibold text-ink-900">List for sale</div>
                <div className="text-[12px] text-ink-400 mt-0.5 font-mono">{listingModal.uid}</div>
              </div>
              <button onClick={() => setListingModal(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Asking price (₹)</label>
                <input type="number" className="input-field mt-2" placeholder="e.g. 5000000"
                       value={form.asking_price} onChange={e => setForm(f => ({...f, asking_price: e.target.value}))}/>
                <div className="text-[11.5px] text-ink-400 mt-1">
                  Estimated value: ₹{Number(listingModal.estimated_value || 0).toLocaleString('en-IN')}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Note to buyers (optional)</label>
                <textarea className="input-field mt-2 resize-none" rows={3}
                          placeholder="Any details about the property, negotiability, etc."
                          value={form.sale_note} onChange={e => setForm(f => ({...f, sale_note: e.target.value}))}/>
              </div>
              <div className="flex gap-2.5 pt-1">
                {myListings[listingModal.id] || listingModal.for_sale ? (
                  <button onClick={() => saveListing(false)} disabled={saving}
                          className="btn flex-1 justify-center" style={{color:'var(--red)'}}>
                    {saving ? 'Removing…' : <><Icon name="X" size={13}/> Remove listing</>}
                  </button>
                ) : (
                  <button onClick={() => setListingModal(null)} className="btn flex-1 justify-center">Cancel</button>
                )}
                <button onClick={() => saveListing(true)} disabled={saving || !form.asking_price}
                        className="btn btn-primary flex-1 justify-center">
                  {saving ? 'Saving…' : <><Icon name="Tag" size={13}/> Publish listing</>}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.CitizenMarketplace = CitizenMarketplace;
