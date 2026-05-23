import React from 'react';

function StepIndicator({ steps, current }) {
  return (
    <div className="flex items-center w-full max-w-[680px]">
      {steps.map((s,i)=>{
        const done = i < current;
        const active = i === current;
        return (
          <React.Fragment key={i}>
            <div className="flex flex-col items-center" style={{flex:'0 0 auto'}}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-[14px] transition-all"
                   style={done ? {background:'#22a559', color:'#fff'} :
                          active ? {background:'var(--ink)', color:'#fbf9f0', boxShadow:'0 0 0 4px rgba(14,24,18,0.10)'} :
                          {background:'#fff', color:'var(--mute)', border:'1px solid var(--line-2)'}}>
                {done ? <Icon name="Check" size={16}/> : i+1}
              </div>
              <div className={`text-[12px] font-medium mt-3 whitespace-nowrap ${active?'text-ink-900':done?'text-ink-700':'text-ink-500'}`}>{s}</div>
            </div>
            {i < steps.length-1 && (
              <div className="flex-1 h-px mx-3 mt-[-26px]"
                   style={{background: done ? '#22a559' : 'var(--line-2)'}}/>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

const PAGE_SIZE = 3;

function MutationForm() {
  const { data: props, loading } = window.useApi("/api/properties", []);
  const [step, setStep] = React.useState(0);
  const [selectedId, setSelectedId] = React.useState(null);
  const [toEmail, setToEmail] = React.useState('');
  const [reason, setReason] = React.useState('Transfer of ownership');
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);
  const [propSearch, setPropSearch] = React.useState('');
  const [propPage, setPropPage] = React.useState(0);
  const [docFiles, setDocFiles] = React.useState({});
  const steps = ['Select property', 'Upload documents', 'Review & submit'];

  if (loading) return <div className="p-8 text-ink-500">Loading…</div>;

  const selectedProp = (props || []).find(p => p.id === selectedId);

  const REQUIRED_DOCS = ['Sale Deed', 'Encumbrance Certificate', 'Buyer Aadhaar (masked)', 'No Objection Certificate'];

  const setDocFile = (idx, file) => setDocFiles(prev => ({ ...prev, [idx]: file }));
  const removeDocFile = (idx) => setDocFiles(prev => { const n = {...prev}; delete n[idx]; return n; });
  const allFiles = Object.values(docFiles).filter(Boolean);

  const handleSubmit = async () => {
    if (!selectedId) { setSubmitError('Please select a property.'); return; }
    if (!toEmail.trim()) { setSubmitError('Please enter the transferee email.'); return; }
    setSubmitting(true);
    setSubmitError('');
    try {
      const r = await window.apiFetch('/api/mutations', {
        method: 'POST',
        body: JSON.stringify({ property_id: selectedId, to_user_email: toEmail, reason }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message || 'Submission failed');

      const mutationId = d.mutation?.id;
      if (mutationId && allFiles.length > 0) {
        for (const f of allFiles) {
          const fd = new FormData();
          fd.append('file', f.file);
          fd.append('name', f.name);
          fd.append('type', f.docType || 'Deed');
          const uploadRes = await window.apiFetchFormData(`/api/mutations/${mutationId}/documents`, fd);
          if (!uploadRes.ok) {
            const err = await uploadRes.json().catch(() => ({}));
            throw new Error(err.message || `Failed to upload ${f.name}`);
          }
        }
      }

      setSubmitted(true);
    } catch(e) {
      setSubmitError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return (
    <PortalFrame portal="citizen" activeKey="mutations" crumbs={['Home','Mutations','Submitted']}>
      <div className="flex flex-col items-center justify-center h-full py-24 text-center px-8">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5" style={{background:'var(--leaf-soft)', color:'#22a559'}}>
          <Icon name="CheckCircle2" size={32}/>
        </div>
        <h2 className="display text-[36px] text-ink-900 leading-tight">Mutation submitted!</h2>
        <p className="text-[14px] text-ink-500 mt-3 max-w-[480px]">Your request has entered the verification queue. Average processing time is 9 working days. You'll be notified on every stage transition.</p>
        <button className="btn btn-primary mt-7" onClick={() => window.location.href='/citizen/dashboard'}>
          <Icon name="Home" size={14}/> Back to dashboard
        </button>
      </div>
    </PortalFrame>
  );

  return (
    <PortalFrame portal="citizen" activeKey="mutations" crumbs={['Home','Mutations','New request']}>
      <PageHeader
        eyebrow="Ownership transfer"
        title={<>Request a <span className="display-italic">mutation</span></>}
        subtitle="Transfer ownership of a property to another party. Average processing time: 9 working days."
        action={
          <div className="inline-flex items-center gap-2 text-[12px] text-ink-500 px-3 py-1.5 rounded-full" style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
            <span className="dot" style={{background:'#22a559'}}/>
            Draft auto-saved <span className="font-mono">2s ago</span>
          </div>
        }
      />

      <div className="px-8 pb-6">
        {/* Step indicator */}
        <div className="panel p-4 mb-4 flex justify-center">
          <StepIndicator steps={steps} current={step}/>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* MAIN */}
          <div className="lg:col-span-2 panel p-6">
            {step === 0 && (
              <div>
                <h3 className="display text-[26px] text-ink-900 leading-tight">Which property are you transferring?</h3>
                <p className="text-[13.5px] text-ink-500 mt-2">Select a property from your registered holdings. Mutations are allowed only for properties with active status.</p>
                <div className="relative mt-5 mb-4">
                  <input className="input-field pl-10" placeholder="Search by address or UID…"
                         value={propSearch} onChange={e => { setPropSearch(e.target.value); setPropPage(0); }}/>
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"><Icon name="Search" size={14}/></span>
                  {propSearch && (
                    <button onClick={() => { setPropSearch(''); setPropPage(0); }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900">
                      <Icon name="X" size={14}/>
                    </button>
                  )}
                </div>
                {(() => {
                  const q = propSearch.toLowerCase();
                  const filtered = (props || []).filter(p =>
                    !q || p.uid.toLowerCase().includes(q) || p.address.toLowerCase().includes(q)
                  );
                  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
                  const page = Math.min(propPage, Math.max(0, totalPages - 1));
                  const pageItems = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
                  return (
                    <>
                      <div className="space-y-2.5">
                        {filtered.length === 0 && (
                          <div className="text-[13px] text-ink-500 py-4">
                            {(props||[]).length === 0 ? 'No properties found in your account.' : 'No properties match your search.'}
                          </div>
                        )}
                        {pageItems.map(p => {
                          const sel = selectedId === p.id;
                          const v = parseInt((p.aerial_variant||'v1').replace('v',''))||1;
                          return (
                            <div key={p.uid} onClick={() => setSelectedId(p.id)}
                                 className="flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all"
                                 style={sel ? {background:'var(--leaf-50)', border:'1.5px solid #22a559'} : {background:'var(--surface)', border:'1px solid var(--line)'}}>
                              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                                   style={sel ? {background:'#22a559', boxShadow:'inset 0 0 0 4px #fff'} : {border:'2px solid var(--line-2)'}}/>
                              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                                <Aerial variant={v} className="w-full h-full" parcel={false}/>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] text-ink-900">{p.uid}</span>
                                  <StatusBadge status={p.status||'active'}/>
                                </div>
                                <div className="text-[14px] font-medium text-ink-900 mt-1">{p.address}</div>
                                <div className="text-[11.5px] text-ink-500 mt-0.5">{p.area_sqft} sq.ft · {p.land_use}</div>
                              </div>
                              <Icon name="ChevronRight" size={16} className="text-ink-500"/>
                            </div>
                          );
                        })}
                      </div>
                      {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-4 pt-3 border-t" style={{borderColor:'var(--line)'}}>
                          <button onClick={() => setPropPage(p => Math.max(0, p - 1))}
                                  disabled={page === 0}
                                  className="btn text-[12.5px]" style={page === 0 ? {opacity:.4, pointerEvents:'none'} : {}}>
                            <Icon name="ChevronLeft" size={13}/> Prev
                          </button>
                          <span className="text-[12px] text-ink-500">
                            <span className="font-mono text-ink-900">{page + 1}</span> of <span className="font-mono text-ink-900">{totalPages}</span>
                            <span className="ml-2 text-ink-400">· {filtered.length} properties</span>
                          </span>
                          <button onClick={() => setPropPage(p => Math.min(totalPages - 1, p + 1))}
                                  disabled={page >= totalPages - 1}
                                  className="btn text-[12.5px]" style={page >= totalPages - 1 ? {opacity:.4, pointerEvents:'none'} : {}}>
                            Next <Icon name="ChevronRight" size={13}/>
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {step === 1 && (
              <div>
                <h3 className="display text-[26px] text-ink-900 leading-tight">Upload supporting documents</h3>
                <p className="text-[13.5px] text-ink-500 mt-2">Click each card to upload the required document. All 4 are mandatory for processing.</p>

                <div className="mt-6 grid grid-cols-2 gap-4">
                  {REQUIRED_DOCS.map((doc, idx) => {
                    const inputId = `doc-input-${idx}`;
                    const uploaded = docFiles[idx] || null;
                    const icons = ['FileText','FileSearch','User','FileCheck'];
                    const hints = [
                      'Registered sale deed · PDF/JPG/PNG',
                      'EC from Sub-Registrar · PDF/JPG/PNG',
                      'Aadhaar with last 4 digits · PDF/JPG/PNG',
                      'NOC from co-owners · PDF/JPG/PNG',
                    ];
                    return (
                      <div key={doc}>
                        <input id={inputId} type="file" accept=".pdf,.jpg,.jpeg,.png" style={{display:'none'}}
                               onChange={e => {
                                 const f = e.target.files[0];
                                 if (f) setDocFile(idx, {
                                   file: f,
                                   name: f.name,
                                   size: f.size > 1024*1024 ? (f.size/1024/1024).toFixed(1)+' MB' : Math.round(f.size/1024)+' KB',
                                   docType: doc,
                                 });
                                 e.target.value = '';
                               }}/>
                        <label htmlFor={inputId} className="block cursor-pointer group">
                          <div className="rounded-2xl p-5 flex flex-col gap-3 transition-all"
                               style={{ border: uploaded ? '1.5px solid #22a559' : '1.5px dashed var(--line-2)',
                                        background: uploaded ? 'var(--leaf-50)' : 'var(--surface-warm)' }}>
                            <div className="flex items-start justify-between">
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                                   style={{background: uploaded ? '#22a559' : 'var(--bg-2)', color: uploaded ? '#fff' : 'var(--mute)'}}>
                                <Icon name={uploaded ? 'CheckCircle2' : icons[idx]} size={18}/>
                              </div>
                              {uploaded && (
                                <button onClick={e => { e.preventDefault(); removeDocFile(idx); }}
                                        className="text-ink-400 hover:text-rose-600 p-1 transition-colors" title="Remove">
                                  <Icon name="X" size={13}/>
                                </button>
                              )}
                            </div>
                            <div>
                              <div className="text-[13.5px] font-semibold text-ink-900">{doc}</div>
                              <div className="text-[11.5px] text-ink-500 mt-0.5">{hints[idx]}</div>
                            </div>
                            {uploaded ? (
                              <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{color:'#22a559'}}>
                                <Icon name="Paperclip" size={12}/>
                                <span className="truncate">{uploaded.name}</span>
                                <span className="text-ink-400 shrink-0">· {uploaded.size}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-[12px] text-ink-500">
                                <Icon name="UploadCloud" size={13}/> Click to upload any photo or PDF
                              </div>
                            )}
                          </div>
                        </label>
                      </div>
                    );
                  })}
                </div>

                {/* Progress summary */}
                <div className="mt-5 flex items-center gap-3 p-3 rounded-xl"
                     style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
                  {(() => {
                    const uploadedCount = Object.keys(docFiles).length;
                    const pct = Math.round((uploadedCount / REQUIRED_DOCS.length) * 100);
                    return (
                      <>
                        <div className="flex-1">
                          <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                            <span className="text-ink-700 font-medium">{uploadedCount} of {REQUIRED_DOCS.length} documents uploaded</span>
                            <span className="font-mono text-ink-900">{pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full overflow-hidden" style={{background:'var(--line)'}}>
                            <div className="h-full rounded-full transition-all" style={{width:`${pct}%`, background:'#22a559'}}/>
                          </div>
                        </div>
                        {uploadedCount === REQUIRED_DOCS.length && (
                          <div className="shrink-0 flex items-center gap-1.5 text-[12px] font-semibold" style={{color:'#22a559'}}>
                            <Icon name="CheckCircle2" size={14}/> Ready
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h3 className="display text-[26px] text-ink-900 leading-tight">Review &amp; confirm</h3>
                <p className="text-[13.5px] text-ink-500 mt-2">Verify every field below. After submission this request enters the verification queue and cannot be edited.</p>

                {/* Property */}
                {selectedProp && (
                  <div className="mt-6 p-4 rounded-2xl flex items-center gap-4" style={{background:'var(--leaf-50)', border:'1.5px solid #22a559'}}>
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                      <Aerial variant={parseInt((selectedProp.aerial_variant||'v1').replace('v',''))||1} className="w-full h-full" parcel={true}/>
                    </div>
                    <div className="flex-1">
                      <div className="font-mono text-[11px] text-ink-900">{selectedProp.uid}</div>
                      <div className="text-[15px] font-semibold text-ink-900 mt-0.5">{selectedProp.address}</div>
                      <div className="text-[12px] text-ink-700 mt-0.5">{selectedProp.area_sqft} sq.ft · {selectedProp.land_use} · {selectedProp.zone}</div>
                    </div>
                    <button onClick={()=>setStep(0)} className="text-[12.5px] text-ink-900 underline underline-offset-2">Change</button>
                  </div>
                )}

                <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5">
                  <div>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Reason</div>
                    <input className="input-field mt-1 text-[13px]" value={reason} onChange={e=>setReason(e.target.value)}/>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider">Transferee email</div>
                    <input className="input-field mt-1 text-[13px] font-mono" placeholder="recipient@example.com" value={toEmail} onChange={e=>setToEmail(e.target.value)}/>
                  </div>
                </div>

                <div className="mt-5 p-4 rounded-2xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                  <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-2">
                    Documents attached · {allFiles.length}
                  </div>
                  {allFiles.length === 0 ? (
                    <div className="text-[12.5px] text-amber-600 flex items-center gap-2">
                      <Icon name="AlertCircle" size={13}/> No documents uploaded — go back to Step 2 to attach files.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {allFiles.map((f,i)=>(
                        <div key={i} className="flex items-center gap-2 text-[12.5px] text-ink-700">
                          <Icon name="FileCheck" size={13} style={{color:'#22a559', flexShrink:0}}/>{f.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-3 mt-5 p-4 rounded-2xl cursor-pointer"
                       style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
                  <input type="checkbox" className="mt-0.5 w-4 h-4 accent-leaf-500"/>
                  <span className="text-[13px] text-ink-700">I declare that the information furnished is true to the best of my knowledge. I understand that providing false information is punishable under Section 199 of the Indian Penal Code.</span>
                </label>
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-between items-center mt-5 pt-4 border-t" style={{borderColor:'var(--line)'}}>
              <button onClick={()=>setStep(Math.max(0, step-1))} className="btn" style={step===0?{opacity:.45, pointerEvents:'none'}:{}}>
                <Icon name="ArrowLeft" size={14}/> Back
              </button>
              <div className="text-[11.5px] text-ink-500">Step <span className="text-ink-900 font-mono">{step+1}</span> of {steps.length}</div>
              {step < steps.length-1 ? (
                <>
                  {step === 1 && Object.keys(docFiles).length < REQUIRED_DOCS.length && (
                    <span className="text-[12px] text-rose-600 flex items-center gap-1">
                      <Icon name="AlertCircle" size={13}/> Upload all {REQUIRED_DOCS.length} documents to continue
                    </span>
                  )}
                  <button onClick={()=>setStep(step+1)} className="btn btn-primary"
                          disabled={(step===0 && !selectedId) || (step===1 && Object.keys(docFiles).length < REQUIRED_DOCS.length)}
                          style={(step===0&&!selectedId)||(step===1&&Object.keys(docFiles).length<REQUIRED_DOCS.length)?{opacity:.45, pointerEvents:'none'}:{}}>
                    Continue <Icon name="ArrowRight" size={14}/>
                  </button>
                </>
              ) : (
                <>
                  {submitError && <span className="text-[12px] text-rose-600">{submitError}</span>}
                  <button onClick={handleSubmit} disabled={submitting} className="btn btn-accent" style={submitting?{opacity:.6}:{}}>
                    <Icon name="ShieldCheck" size={14}/> {submitting ? 'Submitting…' : 'Submit mutation'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* SIDEBAR */}
          <div className="space-y-4">
            <div className="panel p-6">
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.18em] text-ink-700">
                <Icon name="LifeBuoy" size={12}/> WHAT HAPPENS NEXT
              </div>
              <div className="display text-[20px] text-ink-900 mt-3 leading-tight">A 7-stage workflow</div>
              <div className="text-[12.5px] text-ink-500 mt-1.5">Each stage is handled by a certified officer. You'll be notified on every transition.</div>
              <ol className="mt-4 space-y-2.5">
                {['Submitted','Document verification','Field verification','Legal review','Senior review','Mutation registered','Notification sent'].map((s,i)=>(
                  <li key={i} className="flex items-center gap-3 text-[12.5px] text-ink-700">
                    <span className="w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px]"
                          style={{background:'var(--surface-warm)', color:'var(--ink-2)', border:'1px solid var(--line)'}}>{i+1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>

            <div className="panel p-5" style={{background:'var(--amber-soft)', borderColor:'#ecd49c'}}>
              <div className="flex items-start gap-3">
                <Icon name="AlertTriangle" size={16} className="text-amber-600 mt-0.5"/>
                <div>
                  <div className="text-[13px] font-semibold text-ink-900">Government fees apply</div>
                  <div className="text-[11.5px] text-ink-700 mt-1 leading-relaxed">A non-refundable processing fee of <span className="font-mono text-ink-900">₹500</span> and applicable stamp duty will be collected before approval.</div>
                </div>
              </div>
            </div>

            <div className="panel p-5">
              <div className="text-[10.5px] uppercase tracking-wider text-ink-500 mb-3">Talk to support</div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-semibold text-[13px]" style={{background:'#22a559', color:'#fff'}}>VS</div>
                <div>
                  <div className="text-[13px] text-ink-900 font-medium">Vinod S. — Citizen liaison</div>
                  <div className="text-[11.5px] text-ink-500 flex items-center gap-1"><span className="dot" style={{background:'#22a559'}}/> Online · avg. reply 2 min</div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => alert('Chat with Vinod S.\n\nOpening chat window…\n\nFor immediate help:\nsupport@terraledger.gov.in')}
                        className="btn flex-1 justify-center text-[12px]"><Icon name="MessageCircle" size={13}/> Chat</button>
                <button onClick={() => alert('Call Citizen Support\n\n📞 1800-XXX-XXXX\n(Toll free · Mon–Sat 9am–6pm)')}
                        className="btn flex-1 justify-center text-[12px]"><Icon name="Phone" size={13}/> Call</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PortalFrame>
  );
}

window.MutationForm = MutationForm;
