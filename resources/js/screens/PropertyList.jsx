import React from 'react';
import { useNavigate } from 'react-router-dom';

function PropertyCard({ p, onNavigate }) {
  const variant = parseInt((p.aerial_variant || 'v1').replace('v', '')) || 1;
  return (
    <div className="card overflow-hidden group cursor-pointer flex flex-col" onClick={() => onNavigate(p.id)}>
      <div className="h-[140px] relative">
        <Aerial variant={variant} className="absolute inset-0" parcel={true}/>
        <div className="absolute top-4 right-4"><StatusBadge status={p.status || 'active'}/></div>
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <div className="font-mono text-[11px] text-ink-500">{p.uid}</div>
        <div className="text-[15px] font-semibold text-ink-900 mt-1 leading-snug">{p.address}</div>
        <div className="text-[13px] text-ink-500 mt-1">{p.city}</div>
        <div className="mt-5 grid grid-cols-2 gap-4 flex-1">
          <div>
            <div className="text-[10.5px] text-ink-500 uppercase tracking-wider font-semibold">Area</div>
            <div className="text-[13.5px] text-ink-900 font-mono mt-0.5">{p.area_sqft} sq.ft</div>
          </div>
          <div>
            <div className="text-[10.5px] text-ink-500 uppercase tracking-wider font-semibold">Est. Value</div>
            <div className="text-[13.5px] text-ink-900 font-mono mt-0.5">₹{Number(p.estimated_value).toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-ink-100">
          <div className="flex items-center gap-1.5 text-[11.5px] text-ink-500">
            <Icon name="FileText" size={12}/>
            <span>{p.docs || 0} documents</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-900 hover:underline">
            Details <Icon name="ArrowRight" size={12}/>
          </span>
        </div>
      </div>
    </div>
  );
}

const DOC_TYPES = [
  { value:'sale_deed',      label:'Sale Deed' },
  { value:'inheritance',    label:'Inheritance Certificate' },
  { value:'gift_deed',      label:'Gift Deed' },
  { value:'partition_deed', label:'Partition Deed' },
  { value:'court_decree',   label:'Court Decree' },
];

function RegisterPropertyModal({ onClose, onSuccess }) {
  const [step, setStep] = React.useState(1);
  const [form, setForm] = React.useState({
    surveyNumber: '', uid: '', docType: '', ownerName: '', subRegistrar: '', city: '', area: '', description: '', declaredValue: '',
  });
  const [docFile, setDocFile] = React.useState(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [refId, setRefId] = React.useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  React.useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const canStep1 = form.surveyNumber.trim() && form.docType && form.ownerName.trim() && form.subRegistrar.trim();
  const canStep2 = form.city.trim() && form.area.trim() && form.description.trim() && form.declaredValue;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const r = await window.apiFetch('/api/properties/register', {
        method: 'POST',
        body: JSON.stringify({
          survey_number:   form.surveyNumber,
          doc_type:        form.docType,
          owner_name:      form.ownerName,
          sub_registrar:   form.subRegistrar,
          city:            form.city,
          area_sqft:       form.area,
          address:         form.description,
          declared_value:  form.declaredValue,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Registration failed');

      if (docFile && d.property_id) {
        const fd = new FormData();
        fd.append('file', docFile);
        fd.append('name', docFile.name);
        fd.append('type', form.docType || 'Deed');
        await window.apiFetchFormData(`/api/properties/${d.property_id}/documents`, fd);
      }

      setRefId(d.uid);
      setStep(3);
    } catch (e) {
      alert(e.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const overlay = {
    position:'fixed', inset:0, zIndex:500, background:'rgba(14,24,18,0.45)',
    display:'flex', alignItems:'center', justifyContent:'center', backdropFilter:'blur(5px)',
  };
  const modal = {
    width: 520, borderRadius: 20, background:'var(--bg-2)', border:'1px solid var(--line)',
    boxShadow:'0 24px 64px rgba(14,24,18,0.30)', overflow:'hidden',
  };

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{background:'var(--ink)', padding:'20px 24px', display:'flex', alignItems:'center', justifyContent:'space-between'}}>
          <div>
            <div style={{color:'#fbf9f0', fontWeight:700, fontSize:15}}>Register a property</div>
            <div style={{color:'rgba(255,255,255,0.5)', fontSize:11.5, marginTop:3}}>
              {step < 3 ? `Step ${step} of 2 — ${step===1?'Ownership details':'Property details'}` : 'Request submitted'}
            </div>
          </div>
          <button onClick={onClose} style={{background:'rgba(255,255,255,0.1)', border:'none', borderRadius:8,
                                            width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center',
                                            cursor:'pointer', color:'rgba(255,255,255,0.6)'}}>
            <Icon name="X" size={14}/>
          </button>
        </div>

        {/* Step indicators */}
        {step < 3 && (
          <div style={{display:'flex', gap:0, borderBottom:'1px solid var(--line)'}}>
            {['Ownership', 'Property'].map((label, i) => {
              const s = i + 1;
              const active = step === s;
              const done = step > s;
              return (
                <div key={label} style={{flex:1, padding:'12px 20px', display:'flex', alignItems:'center', gap:8,
                                         borderRight: i===0 ? '1px solid var(--line)' : 'none',
                                         background: active ? 'var(--surface)' : 'var(--bg-2)'}}>
                  <div style={{width:22, height:22, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                               fontSize:11, fontWeight:700,
                               background: done ? '#22a559' : active ? 'var(--ink)' : 'var(--line)',
                               color: (done || active) ? '#fff' : 'var(--mute)'}}>
                    {done ? <Icon name="Check" size={11}/> : s}
                  </div>
                  <span style={{fontSize:12.5, fontWeight:600, color: active ? 'var(--ink-900)' : 'var(--mute)'}}>{label}</span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{padding:'24px'}}>

          {/* Step 1: Ownership */}
          {step === 1 && (
            <div style={{display:'flex', flexDirection:'column', gap:16}}>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
                <div>
                  <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Survey / Plot No.</label>
                  <input className="input-field" placeholder="e.g. 123/4A" value={form.surveyNumber}
                         onChange={e => set('surveyNumber', e.target.value)}/>
                </div>
                <div>
                  <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Existing UID (optional)</label>
                  <input className="input-field" placeholder="e.g. BLR/2021/00123" value={form.uid}
                         onChange={e => set('uid', e.target.value)}/>
                </div>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Document type</label>
                <div style={{display:'flex', flexWrap:'wrap', gap:8}}>
                  {DOC_TYPES.map(d => (
                    <button key={d.value} onClick={() => set('docType', d.value)}
                            style={{padding:'6px 14px', borderRadius:999, fontSize:12.5, fontWeight:500, cursor:'pointer', transition:'all .15s',
                                    background: form.docType===d.value ? 'var(--ink)' : 'var(--surface)',
                                    color: form.docType===d.value ? '#fbf9f0' : 'var(--ink-2)',
                                    border: `1px solid ${form.docType===d.value ? 'var(--ink)' : 'var(--line-2)'}`}}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Owner name (as on document)</label>
                <input className="input-field" placeholder="Full legal name" value={form.ownerName}
                       onChange={e => set('ownerName', e.target.value)}/>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Sub-Registrar Office</label>
                <input className="input-field" placeholder="e.g. SRO Bengaluru South" value={form.subRegistrar}
                       onChange={e => set('subRegistrar', e.target.value)}/>
                <div style={{fontSize:11, color:'var(--mute)', marginTop:4}}>Enter the Sub-Registrar Office where the document was originally registered.</div>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>
                  {form.docType ? `Upload your ${DOC_TYPES.find(d => d.value === form.docType)?.label}` : 'Upload supporting document'}
                </label>
                <label style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8,
                               padding:'24px', borderRadius:12, cursor:'pointer', transition:'background .15s',
                               background: docFile ? 'var(--leaf-soft)' : 'var(--surface)',
                               border:`2px dashed ${docFile ? '#22a559' : 'var(--line-2)'}`}}>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{display:'none'}}
                         onChange={e => setDocFile(e.target.files[0])}/>
                  {docFile
                    ? <><Icon name="CheckCircle2" size={22} style={{color:'#22a559'}}/><span style={{fontSize:12.5, fontWeight:600, color:'#22a559'}}>{docFile.name}</span></>
                    : <><Icon name="Upload" size={22} style={{color:'var(--mute-2)'}}/><span style={{fontSize:12.5, color:'var(--mute)'}}>Click to upload PDF, JPG or PNG (max 10 MB)</span></>
                  }
                </label>
                <div style={{fontSize:11.5, color:'var(--mute)', marginTop:6}}>
                  {{
                    'sale_deed':               'Upload the registered Sale Deed issued by the Sub-Registrar.',
                    'inheritance':             'Upload the Succession/Inheritance Certificate issued by a competent court.',
                    'gift_deed':               'Upload the registered Gift Deed signed by both parties.',
                    'partition_deed':          'Upload the notarised Partition Deed agreed upon by all co-owners.',
                    'court_decree':            'Upload the certified copy of the Court Decree / Order.',
                  }[form.docType] || 'Select a document type above to see what to upload.'}
                </div>
              </div>
              <button disabled={!canStep1} onClick={() => setStep(2)}
                      className="btn btn-primary w-full justify-center"
                      style={{opacity: canStep1 ? 1 : 0.45, cursor: canStep1 ? 'pointer' : 'not-allowed'}}>
                Continue <Icon name="ArrowRight" size={14}/>
              </button>
            </div>
          )}

          {/* Step 2: Property details */}
          {step === 2 && (
            <div style={{display:'flex', flexDirection:'column', gap:16}}>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
                <div>
                  <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>City / Taluk</label>
                  <input className="input-field" placeholder="e.g. Bengaluru" value={form.city}
                         onChange={e => set('city', e.target.value)}/>
                </div>
                <div>
                  <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Area (sq.ft)</label>
                  <input className="input-field" placeholder="e.g. 1200" type="number" value={form.area}
                         onChange={e => set('area', e.target.value)}/>
                </div>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Property address</label>
                <input className="input-field" placeholder="Street, locality, pin code" value={form.description}
                       onChange={e => set('description', e.target.value)}/>
              </div>
              <div>
                <label style={{fontSize:11.5, fontWeight:600, color:'var(--ink-2)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.06em'}}>Your declared value (₹)</label>
                <input className="input-field" placeholder="e.g. 5000000" type="number" min="0" value={form.declaredValue}
                       onChange={e => set('declaredValue', e.target.value)}/>
                <div style={{fontSize:11, color:'var(--mute)', marginTop:4}}>Officer will assess the official value during site visit. This is your self-declaration.</div>
              </div>

              {/* Stamp Duty Calculator */}
              {form.declaredValue > 0 && (() => {
                const val = parseFloat(form.declaredValue) || 0;
                const stampDuty = Math.round(val * 0.07);
                const regFee = Math.min(Math.round(val * 0.01), 30000);
                const total = stampDuty + regFee;
                const fmt = n => '₹' + n.toLocaleString('en-IN');
                return (
                  <div style={{borderRadius:12, border:'1px solid var(--line)', overflow:'hidden'}}>
                    <div style={{padding:'10px 14px', background:'var(--surface)', borderBottom:'1px solid var(--line)', display:'flex', alignItems:'center', gap:6}}>
                      <Icon name="Calculator" size={13} style={{color:'var(--mute)'}}/>
                      <span style={{fontSize:11.5, fontWeight:700, color:'var(--ink-2)', textTransform:'uppercase', letterSpacing:'0.06em'}}>Estimated govt. charges</span>
                    </div>
                    <div style={{padding:'12px 14px', display:'flex', flexDirection:'column', gap:8}}>
                      <div style={{display:'flex', justifyContent:'space-between', fontSize:13, color:'var(--ink-700)'}}>
                        <span>Stamp duty <span style={{fontSize:11, color:'var(--mute)'}}>@ 7%</span></span>
                        <span className="font-mono">{fmt(stampDuty)}</span>
                      </div>
                      <div style={{display:'flex', justifyContent:'space-between', fontSize:13, color:'var(--ink-700)'}}>
                        <span>Registration fee <span style={{fontSize:11, color:'var(--mute)'}}>@ 1% (max ₹30,000)</span></span>
                        <span className="font-mono">{fmt(regFee)}</span>
                      </div>
                      <div style={{borderTop:'1px solid var(--line)', paddingTop:8, display:'flex', justifyContent:'space-between', fontSize:13.5, fontWeight:700, color:'var(--ink-900)'}}>
                        <span>Total payable</span>
                        <span className="font-mono">{fmt(total)}</span>
                      </div>
                      <div style={{fontSize:11, color:'var(--mute)'}}>Indicative only · based on Karnataka rates · final amount confirmed by SRO.</div>
                    </div>
                  </div>
                );
              })()}

              <div style={{padding:'14px 16px', borderRadius:12, background:'var(--amber-soft)', border:'1px solid #f5ddb0', display:'flex', gap:10, alignItems:'flex-start'}}>
                <Icon name="Info" size={15} style={{color:'#c97a14', flexShrink:0, marginTop:1}}/>
                <div style={{fontSize:12, color:'#7a4d0a', lineHeight:1.5}}>
                  Verification may take <strong>3–5 business days</strong>. A field officer will visit the property. You'll receive a confirmation on your registered mobile.
                </div>
              </div>
              <div style={{display:'flex', gap:10}}>
                <button onClick={() => setStep(1)} className="btn" style={{flex:1}}>
                  <Icon name="ArrowLeft" size={14}/> Back
                </button>
                <button disabled={!canStep2 || submitting} onClick={handleSubmit}
                        className="btn btn-primary" style={{flex:2, justifyContent:'center',
                        opacity: canStep2 && !submitting ? 1 : 0.45, cursor: canStep2 && !submitting ? 'pointer' : 'not-allowed'}}>
                  {submitting ? <><Icon name="Loader" size={14} style={{animation:'spin 1s linear infinite'}}/> Submitting…</> : <><Icon name="Send" size={14}/> Submit request</>}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Success */}
          {step === 3 && (
            <div style={{display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center', gap:16, padding:'8px 0 4px'}}>
              <div style={{width:64, height:64, borderRadius:'50%', background:'var(--leaf-soft)', display:'flex', alignItems:'center', justifyContent:'center'}}>
                <Icon name="CheckCircle2" size={32} style={{color:'#22a559'}}/>
              </div>
              <div>
                <div style={{fontSize:18, fontWeight:700, color:'var(--ink-900)'}}>Request submitted!</div>
                <div style={{fontSize:13, color:'var(--mute)', marginTop:6, lineHeight:1.5}}>
                  Your property is <strong>pending verification</strong>.<br/>A field officer will visit, confirm the value, and activate it within 3–5 days.
                </div>
              </div>
              <div style={{padding:'12px 20px', borderRadius:12, background:'var(--surface)', border:'1px solid var(--line)', width:'100%'}}>
                <div style={{fontSize:11, color:'var(--mute)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:4}}>Reference ID</div>
                <div style={{fontFamily:'monospace', fontSize:18, fontWeight:700, color:'var(--ink-900)', letterSpacing:'0.05em'}}>{refId}</div>
              </div>
              <div style={{fontSize:12, color:'var(--mute)'}}>Save this reference ID to track your request status.</div>
              <button onClick={() => { onSuccess(refId); onClose(); }} className="btn btn-primary w-full justify-center" style={{marginTop:4}}>
                Done
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function PropertyList() {
  const navigate = useNavigate();
  const { toast, Toasts } = window.useToast();
  const { data: props, loading } = window.useApi('/api/properties', []);
  const [active, setActive] = React.useState('all');
  const [search, setSearch]   = React.useState('');
  const [view, setView]       = React.useState('grid');
  const [sort, setSort]       = React.useState('recent');
  const [showRegister, setShowRegister] = React.useState(false);

  if (loading) return <div className="p-8">Loading properties...</div>;

  const statusMap = { clear:'active', disputed:'disputed', suspended:'suspended', mutation_pending:'pending', pending_verification:'pending', rejected:'suspended' };
  const filtered = (props || []).filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.uid?.toLowerCase().includes(q) || p.address?.toLowerCase().includes(q) || p.survey_number?.toLowerCase().includes(q);
    const matchStatus = active === 'all' || statusMap[p.status] === active || p.status === active;
    return matchSearch && matchStatus;
  });

  const statusCounts = { all: (props||[]).length };
  (props||[]).forEach(p => {
    const k = statusMap[p.status] || p.status;
    statusCounts[k] = (statusCounts[k]||0) + 1;
  });

  const handleExport = () => {
    if (!props?.length) { toast('No data to export', 'error'); return; }
    window.downloadCSV('properties.csv', props.map(p => ({
      uid: p.uid, address: p.address, city: p.city, zone: p.zone,
      area_sqft: p.area_sqft, land_use: p.land_use,
      estimated_value: p.estimated_value, status: p.status,
    })));
    toast(`Exported ${props.length} properties`);
  };

  return (
    <PortalFrame portal="citizen" activeKey="properties" crumbs={['Home','My Properties']}>
      <Toasts/>
      {showRegister && (
        <RegisterPropertyModal
          onClose={() => setShowRegister(false)}
          onSuccess={(ref) => toast(`Registration filed — Ref: ${ref}`, 'success')}
        />
      )}
      <PageHeader
        eyebrow="Your portfolio"
        title={<>Properties registered in <span className="display-italic">your</span> name</>}
        subtitle={`${props?.length || 0} parcels in your account`}
        action={
          <div className="flex gap-2.5">
            <button onClick={handleExport} className="btn"><Icon name="Download" size={14}/> Export CSV</button>
            <button onClick={() => setShowRegister(true)} className="btn btn-primary">
              <Icon name="Plus" size={14}/> Register new
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">
        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[280px] max-w-[420px]">
            <input className="input-field pl-9" placeholder="Search by UID, address, survey #…"
                   value={search} onChange={e => setSearch(e.target.value)}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-500 hover:text-ink-900">
                <Icon name="X" size={13}/>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            {[
              { k:'all',       l:'All',       c:'#5a665b' },
              { k:'active',    l:'Active',    c:'#22a559' },
              { k:'disputed',  l:'Disputed',  c:'#c97a14' },
              { k:'suspended', l:'Suspended', c:'#b53224' },
            ].map(t=>(
              <button key={t.k} onClick={()=>setActive(t.k)}
                className="px-3 py-1.5 rounded-full text-[12.5px] font-medium flex items-center gap-2 transition-colors"
                style={active===t.k ? {background:'var(--ink)', color:'#fbf9f0'} : {color:'var(--ink-2)'}}>
                <span className="dot" style={{background:t.c, opacity: active===t.k ? 1 : 0.9}}/>
                {t.l}
                <span className="font-mono text-[10.5px]" style={{opacity:.7}}>{statusCounts[t.k]||0}</span>
              </button>
            ))}
          </div>

          <div className="flex-1"/>

          <div className="flex items-center gap-1 p-1 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            {[['grid','LayoutGrid'],['list','List'],['map','Map']].map(([v,ic])=>(
              <button key={v} onClick={()=>setView(v)} className="px-2.5 py-1.5 rounded-full"
                      style={view===v?{background:'var(--ink)', color:'#fbf9f0'}:{color:'var(--ink-700)'}}>
                <Icon name={ic} size={13}/>
              </button>
            ))}
          </div>

          <button onClick={()=>setSort(s => s==='recent'?'value':'recent')} className="btn">
            <Icon name="ArrowUpDown" size={13}/> {sort==='recent'?'Recent':'By value'}
          </button>
        </div>

        {/* Registration tracker */}
        {(() => {
          const pending = (props || []).filter(p => p.status === 'pending_verification' || p.status === 'field_visit');
          if (!pending.length) return null;
          return (
            <div className="panel overflow-hidden">
              <div className="px-6 pt-5 pb-3 border-b flex items-center gap-3" style={{ borderColor: 'var(--line)' }}>
                <Icon name="ClipboardList" size={16} style={{ color: '#c97a14' }}/>
                <div>
                  <div className="display text-[18px] text-ink-900 leading-none">Pending registrations</div>
                  <div className="text-[12px] text-ink-500 mt-0.5">{pending.length} property awaiting officer verification</div>
                </div>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
                {pending.map(p => {
                  const steps = [
                    { label: 'Submitted',   done: true },
                    { label: 'Field Visit', done: p.status === 'field_visit' },
                    { label: 'Approved',    done: false },
                  ];
                  const activeIdx = p.status === 'field_visit' ? 1 : 0;
                  return (
                    <div key={p.id} className="px-6 py-4 flex items-center gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="font-mono text-[11px] text-ink-400">{p.uid}</div>
                        <div className="text-[13.5px] font-semibold text-ink-900 truncate">{p.address}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {steps.map((s, i) => (
                          <React.Fragment key={s.label}>
                            <div className="flex flex-col items-center gap-1">
                              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                                   style={s.done ? { background: '#22a559', color: '#fff' }
                                        : i === activeIdx + 1 ? { background: '#c97a14', color: '#fff' }
                                        : { background: 'var(--line)', color: 'var(--ink-3)' }}>
                                {s.done ? <Icon name="Check" size={10}/> : i + 1}
                              </div>
                              <div className="text-[9px] text-ink-400 whitespace-nowrap">{s.label}</div>
                            </div>
                            {i < steps.length - 1 && (
                              <div className="w-8 h-px mb-4" style={{ background: s.done ? '#22a559' : 'var(--line-2)' }}/>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                            style={{ background: p.status === 'field_visit' ? '#dde9fb' : 'var(--amber-soft)',
                                     color: p.status === 'field_visit' ? '#1f4d99' : '#a85a0c' }}>
                        {p.status === 'field_visit' ? 'Field Visit' : 'Pending Review'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {search && filtered.length === 0 && (
          <div className="text-center py-12 text-ink-500">No properties match "<strong>{search}</strong>"</div>
        )}

        {/* Grid */}
        <div className={view==='list'
          ? "space-y-3"
          : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"}>
          {filtered.map(p => <PropertyCard key={p.uid} p={p} onNavigate={id => navigate(`/citizen/properties/${id}`)}/>)}

          {!search && (
            <div onClick={() => setShowRegister(true)}
                 className="card flex flex-col items-center justify-center text-center min-h-[320px] cursor-pointer group"
                 style={{borderStyle:'dashed', background:'var(--surface-warm)'}}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-transform group-hover:scale-110"
                   style={{background:'var(--ink)', color:'#fbf9f0'}}>
                <Icon name="Plus" size={20}/>
              </div>
              <div className="display text-[22px] text-ink-900">Register a property</div>
              <div className="text-[12.5px] text-ink-500 mt-2 max-w-[240px]">Link a sale deed or inheritance certificate to add a new parcel.</div>
              <div className="mt-4 text-[12px] font-semibold text-ink-900 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Start <Icon name="ArrowRight" size={11}/>
              </div>
            </div>
          )}
        </div>
      </div>
    </PortalFrame>
  );
}

window.PropertyList = PropertyList;
