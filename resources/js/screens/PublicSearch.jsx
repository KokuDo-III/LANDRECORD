import React from 'react';

function PublicSearch() {
  const [query, setQuery]       = React.useState('');
  const [results, setResults]   = React.useState([]);
  const [loading, setLoading]   = React.useState(false);
  const [searched, setSearched] = React.useState(false);
  const [error, setError]       = React.useState('');

  const search = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/public/search?q=${encodeURIComponent(query.trim())}`, {
        headers: { Accept: 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Search failed');
      setResults(json.properties || []);
      setSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{minHeight:'100vh', background:'var(--bg)', fontFamily:'Inter,sans-serif'}}>

      {/* Header */}
      <div style={{background:'var(--ink)', padding:'16px 24px', display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <div style={{display:'flex', alignItems:'center', gap:10}}>
          <div style={{width:32, height:32, borderRadius:8, background:'rgba(255,255,255,0.12)', display:'flex', alignItems:'center', justifyContent:'center'}}>
            <Icon name="MapPin" size={16} style={{color:'#fbf9f0'}}/>
          </div>
          <span style={{color:'#fbf9f0', fontWeight:700, fontSize:15, letterSpacing:'-0.3px'}}>TerraLedger</span>
        </div>
        <a href="/login" style={{fontSize:13, fontWeight:600, color:'rgba(255,255,255,0.75)', textDecoration:'none',
                                  padding:'7px 16px', borderRadius:999, border:'1px solid rgba(255,255,255,0.2)'}}>
          Sign in
        </a>
      </div>

      {/* Hero */}
      <div style={{textAlign:'center', padding:'64px 24px 40px'}}>
        <div style={{display:'inline-flex', alignItems:'center', gap:6, fontSize:11.5, fontWeight:700,
                     letterSpacing:'0.15em', textTransform:'uppercase', color:'var(--mute)',
                     padding:'5px 12px', borderRadius:999, background:'var(--surface)', border:'1px solid var(--line)', marginBottom:20}}>
          <Icon name="Search" size={11}/> Public Property Search
        </div>
        <h1 style={{fontFamily:"'Instrument Serif',serif", fontSize:48, letterSpacing:'-1.5px',
                    color:'var(--ink)', lineHeight:1.1, margin:'0 0 14px'}}>
          Search land records
        </h1>
        <p style={{fontSize:15, color:'var(--mute)', maxWidth:480, margin:'0 auto 32px', lineHeight:1.6}}>
          Look up any registered property by UID, address, or owner name. No login required.
        </p>

        {/* Search box */}
        <form onSubmit={search} style={{maxWidth:560, margin:'0 auto', display:'flex', gap:8}}>
          <div style={{flex:1, position:'relative'}}>
            <span style={{position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', pointerEvents:'none'}}>
              <Icon name="Search" size={15} style={{color:'var(--mute)'}}/>
            </span>
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Property UID, address or owner name…"
              style={{width:'100%', padding:'13px 14px 13px 40px', borderRadius:14, fontSize:14,
                      border:'1.5px solid var(--line)', background:'var(--surface)', color:'var(--ink)',
                      outline:'none', boxSizing:'border-box'}}
            />
          </div>
          <button type="submit" disabled={loading || !query.trim()}
                  style={{padding:'13px 22px', borderRadius:14, background:'var(--ink)', color:'#fbf9f0',
                          border:'none', fontWeight:600, fontSize:14, cursor:'pointer',
                          opacity: loading || !query.trim() ? 0.5 : 1}}>
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {error && (
          <div style={{maxWidth:560, margin:'12px auto 0', padding:'10px 14px', borderRadius:10,
                       background:'var(--red-soft)', border:'1px solid rgba(181,50,36,0.2)',
                       fontSize:13, color:'var(--red)'}}>
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <div style={{maxWidth:760, margin:'0 auto', padding:'0 24px 64px'}}>
        {searched && results.length === 0 && (
          <div style={{textAlign:'center', padding:'48px 0'}}>
            <div style={{width:56, height:56, borderRadius:16, background:'var(--surface)', border:'1px solid var(--line)',
                         display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px'}}>
              <Icon name="SearchX" size={24} style={{color:'var(--mute)'}}/>
            </div>
            <div style={{fontSize:16, fontWeight:600, color:'var(--ink-900)'}}>No properties found</div>
            <div style={{fontSize:13.5, color:'var(--mute)', marginTop:6}}>Try a different UID, address, or owner name.</div>
          </div>
        )}

        {results.length > 0 && (
          <>
            <div style={{fontSize:12.5, color:'var(--mute)', marginBottom:16}}>
              <span style={{fontWeight:600, color:'var(--ink-900)'}}>{results.length}</span> {results.length === 1 ? 'property' : 'properties'} found
            </div>
            <div style={{display:'flex', flexDirection:'column', gap:12}}>
              {results.map(p => (
                <div key={p.uid} style={{background:'var(--surface)', border:'1px solid var(--line)',
                                         borderRadius:16, padding:'20px 24px',
                                         display:'grid', gridTemplateColumns:'1fr auto', gap:16, alignItems:'center'}}>
                  <div>
                    <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:6}}>
                      <span style={{fontFamily:'monospace', fontSize:12, fontWeight:700, color:'var(--ink-900)',
                                    background:'var(--bg-2)', padding:'2px 8px', borderRadius:6}}>{p.uid}</span>
                      <span style={{fontSize:11.5, fontWeight:600, padding:'2px 8px', borderRadius:999,
                                    background: p.status === 'clear' ? '#e6f7ee' : '#fbe8d0',
                                    color: p.status === 'clear' ? '#22a559' : '#a85a0c'}}>
                        {p.status}
                      </span>
                    </div>
                    <div style={{fontSize:15, fontWeight:600, color:'var(--ink-900)', marginBottom:4}}>{p.address}</div>
                    <div style={{display:'flex', gap:16, fontSize:12.5, color:'var(--mute)'}}>
                      <span><Icon name="Maximize2" size={11} style={{marginRight:4}}/>{p.area_sqft} sq.ft</span>
                      <span><Icon name="Tag" size={11} style={{marginRight:4}}/>{p.land_use}</span>
                      <span><Icon name="MapPin" size={11} style={{marginRight:4}}/>{p.zone}</span>
                    </div>
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontSize:13, color:'var(--mute)', marginBottom:4}}>Est. value</div>
                    <div style={{fontSize:16, fontWeight:700, color:'var(--ink-900)', fontFamily:'monospace'}}>
                      ₹{Number(p.estimated_value).toLocaleString('en-IN')}
                    </div>
                    <a href="/login" style={{display:'inline-flex', alignItems:'center', gap:5, marginTop:10,
                                             fontSize:12.5, fontWeight:600, color:'var(--ink)',
                                             textDecoration:'none', padding:'6px 12px', borderRadius:8,
                                             border:'1px solid var(--line)', background:'var(--bg-2)'}}>
                      <Icon name="LogIn" size={12}/> View full details
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div style={{marginTop:24, padding:'14px 18px', borderRadius:12,
                         background:'var(--amber-soft)', border:'1px solid #f5ddb0',
                         display:'flex', gap:10, alignItems:'flex-start'}}>
              <Icon name="Info" size={14} style={{color:'#c97a14', flexShrink:0, marginTop:1}}/>
              <div style={{fontSize:12.5, color:'#7a4d0a', lineHeight:1.5}}>
                Only properties with <strong>clear</strong> status are shown in public search. Owner details, documents, and tax history require login.
              </div>
            </div>
          </>
        )}

        {!searched && (
          <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginTop:8}}>
            {[
              { icon:'Search', title:'Search by UID', desc:'Enter a property UID like BEN/2026/12345' },
              { icon:'MapPin', title:'Search by address', desc:'Enter street name, locality or pin code' },
              { icon:'User',   title:'Search by owner', desc:'Enter the owner\'s name as on document' },
            ].map(tip => (
              <div key={tip.title} style={{padding:'18px', borderRadius:14, background:'var(--surface)',
                                           border:'1px solid var(--line)', textAlign:'center'}}>
                <div style={{width:36, height:36, borderRadius:10, background:'var(--bg-2)',
                              display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 10px'}}>
                  <Icon name={tip.icon} size={16} style={{color:'var(--mute)'}}/>
                </div>
                <div style={{fontSize:13, fontWeight:600, color:'var(--ink-900)', marginBottom:4}}>{tip.title}</div>
                <div style={{fontSize:12, color:'var(--mute)', lineHeight:1.5}}>{tip.desc}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

window.PublicSearch = PublicSearch;
