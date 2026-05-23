import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

const STATUS_COLOR = {
  'Open':        '#2b6dd0',
  'In Progress': '#c97a14',
  'Resolved':    '#22a559',
};

const TYPE_COLOR = {
  'Ownership': '#7a55d6',
  'Boundary':  '#2b6dd0',
  'Tax':       '#c97a14',
};

function CitizenDisputes() {
  const { data, loading, reload } = window.useApi('/api/citizen/disputes', null);
  const [tab, setTab]             = React.useState('all');
  const [search, setSearch]       = React.useState('');
  const [selected, setSelected]   = React.useState(null);
  const [filing, setFiling]       = React.useState(false);
  const [form, setForm]           = React.useState({ property_id: '', type: 'Ownership', description: '' });
  const [formBusy, setFormBusy]   = React.useState(false);
  const [formError, setFormError] = React.useState('');
  const [evidenceFile, setEvidenceFile] = React.useState(null);
  const { toast, Toasts }         = window.useToast();
  const propertiesData            = window.useApi('/api/properties', null);

  if (loading || !data) return <div className="p-8">Loading...</div>;

  const { disputes, counts } = data;
  const properties = propertiesData?.data || [];

  const tabs = [
    { key: 'all',         label: 'All',         count: disputes.length },
    { key: 'Open',        label: 'Open',         count: counts.open },
    { key: 'In Progress', label: 'In Progress',  count: counts.in_progress },
    { key: 'Resolved',    label: 'Resolved',     count: counts.resolved },
  ];

  const filtered = disputes.filter(d => {
    if (tab !== 'all' && d.status !== tab) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return d.type.toLowerCase().includes(q)
          || d.description.toLowerCase().includes(q)
          || (d.property?.address || '').toLowerCase().includes(q)
          || (d.property?.uid || '').toLowerCase().includes(q);
    }
    return true;
  });

  const handleFile = async () => {
    if (!form.property_id || !form.description.trim()) {
      setFormError('Please fill in all fields.');
      return;
    }
    setFormBusy(true);
    setFormError('');
    try {
      const token = localStorage.getItem('tl_token');
      const res = await fetch('/api/citizen/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Failed to file dispute');

      if (evidenceFile && json.dispute?.id) {
        const fd = new FormData();
        fd.append('file', evidenceFile);
        fd.append('name', evidenceFile.name);
        await window.apiFetchFormData(`/api/citizen/disputes/${json.dispute.id}/documents`, fd);
      }

      setFiling(false);
      setForm({ property_id: '', type: 'Ownership', description: '' });
      setEvidenceFile(null);
      toast('Dispute filed successfully');
      window.location.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormBusy(false);
    }
  };

  return (
    <PortalFrame portal="citizen" activeKey="disputes" crumbs={['Citizen', 'Disputes']}>
      <Toasts/>
      <PageHeader
        eyebrow="Your cases"
        title={<>Property <span className="display-italic">disputes</span></>}
        subtitle="Track ownership, boundary, and tax disputes linked to your properties."
        action={
          <div className="flex gap-2.5">
            <button onClick={() => { window.downloadCSV('disputes.csv', filtered.map(d => ({ id: d.id, type: d.type, status: d.status, property: d.property?.uid, filed: d.filed_at }))); toast('Exported'); }}
                    className="btn">
              <Icon name="Download" size={14}/> Export
            </button>
            <button onClick={() => setFiling(true)} className="btn btn-primary">
              <Icon name="Plus" size={14}/> File dispute
            </button>
          </div>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* KPI row */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { label: 'Open',        value: counts.open,        color:'#2b6dd0', icon:'GitPullRequest' },
            { label: 'In Progress', value: counts.in_progress, color:'#c97a14', icon:'RefreshCw' },
            { label: 'Resolved',    value: counts.resolved,    color:'#22a559', icon:'CheckCircle2' },
          ].map((s, i) => (
            <div key={i} className="card overflow-hidden cursor-pointer" onClick={() => setTab(i===0?'Open':i===1?'In Progress':'Resolved')}>
              <div className="h-1 rounded-t-[18px]" style={{background: s.color}}/>
              <div className="p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`, color: s.color}}>
                  <Icon name={s.icon} size={20}/>
                </div>
                <div>
                  <div className="display text-[36px] leading-none" style={{color: s.color}}>{s.value}</div>
                  <div className="text-[12.5px] text-ink-500 mt-1">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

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
            <input className="input-field pl-9 w-64 text-[13px]" placeholder="Search disputes…"
                   value={search} onChange={e => setSearch(e.target.value)}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Search" size={14}/></span>
          </div>
        </div>

        {/* Disputes list */}
        {filtered.length === 0 ? (
          <div className="panel flex flex-col items-center py-16 gap-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{background:'var(--leaf-soft)'}}>
              <Icon name="Scale" size={24} style={{color:'#22a559'}}/>
            </div>
            <div>
              <div className="text-[15px] font-semibold text-ink-900 text-center">No disputes found</div>
              <div className="text-[13px] text-ink-400 mt-1 text-center">All clear — or try a different filter.</div>
            </div>
            <button onClick={() => setFiling(true)} className="btn btn-primary mt-1">
              <Icon name="Plus" size={14}/> File a new dispute
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(d => (
              <div key={d.id} onClick={() => setSelected(d)}
                   className="panel p-5 cursor-pointer hover:shadow-md transition-shadow flex items-start gap-4 group">
                {/* Type icon */}
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${TYPE_COLOR[d.type]||'#8a8f82'}18`, color: TYPE_COLOR[d.type]||'#8a8f82'}}>
                  <Icon name={d.type==='Ownership'?'User':d.type==='Boundary'?'Map':'Receipt'} size={18}/>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full"
                          style={{background:`${TYPE_COLOR[d.type]||'#8a8f82'}18`, color: TYPE_COLOR[d.type]||'#5a665b'}}>
                      {d.type}
                    </span>
                    <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full"
                          style={{background:`${STATUS_COLOR[d.status]||'#8a8f82'}18`, color: STATUS_COLOR[d.status]||'#5a665b'}}>
                      <span className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style={{background: STATUS_COLOR[d.status]||'#8a8f82'}}/>
                      {d.status}
                    </span>
                    <span className="text-[11.5px] text-ink-400">Filed {d.filed_at}</span>
                    {d.resolved_at && <span className="text-[11.5px] text-ink-400">· Resolved {d.resolved_at}</span>}
                  </div>
                  <p className="text-[13px] text-ink-700 mt-2 leading-relaxed line-clamp-2">{d.description}</p>
                  {d.property && (
                    <div className="flex items-center gap-1.5 mt-2">
                      <Icon name="MapPin" size={11} className="text-ink-400"/>
                      <span className="text-[11.5px] text-ink-400">{d.property.address}</span>
                      <span className="font-mono text-[10.5px] text-ink-300">· {d.property.uid}</span>
                    </div>
                  )}
                </div>

                <Icon name="ChevronRight" size={16} className="text-ink-300 group-hover:text-ink-600 transition-colors shrink-0 mt-1"/>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail slide-over */}
      {selected && (
        <>
          <div className="fixed inset-0 z-40" style={{background:'rgba(14,24,18,0.4)', backdropFilter:'blur(3px)'}}
               onClick={() => setSelected(null)}/>
          <div className="fixed right-0 top-0 bottom-0 z-50 w-[440px] overflow-y-auto flex flex-col"
               style={{background:'var(--bg)', borderLeft:'1px solid var(--line)', boxShadow:'-20px 0 60px -10px rgba(14,24,18,0.15)'}}>
            <div className="flex items-center justify-between px-6 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
              <div>
                <div className="text-[16px] font-semibold text-ink-900">Dispute #{selected.id}</div>
                <div className="text-[12px] text-ink-400 mt-0.5">Filed {selected.filed_at}</div>
              </div>
              <button onClick={() => setSelected(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>

            <div className="p-6 space-y-5 flex-1">
              {/* Status */}
              <div className="flex items-center justify-between p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="text-[12.5px] text-ink-500 font-medium">Current status</div>
                <span className="text-[13px] font-bold px-3 py-1.5 rounded-full"
                      style={{background:`${STATUS_COLOR[selected.status]}18`, color: STATUS_COLOR[selected.status]}}>
                  <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle" style={{background: STATUS_COLOR[selected.status]}}/>
                  {selected.status}
                </span>
              </div>

              {/* Type + property */}
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="flex-1 p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                    <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Type</div>
                    <div className="text-[14px] font-semibold text-ink-900">{selected.type}</div>
                  </div>
                  {selected.resolved_at && (
                    <div className="flex-1 p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                      <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Resolved</div>
                      <div className="text-[14px] font-semibold text-ink-900">{selected.resolved_at}</div>
                    </div>
                  )}
                </div>

                {selected.property && (
                  <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                    <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Property</div>
                    <div className="text-[14px] font-semibold text-ink-900">{selected.property.address}</div>
                    <div className="font-mono text-[11.5px] text-ink-400 mt-0.5">{selected.property.uid}</div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-2">Description</div>
                <p className="text-[13.5px] text-ink-700 leading-relaxed">{selected.description}</p>
              </div>

              {/* Timeline */}
              <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-3">Timeline</div>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{background:'#2b6dd018',color:'#2b6dd0'}}>
                      <Icon name="FilePlus" size={12}/>
                    </div>
                    <div>
                      <div className="text-[12.5px] font-semibold text-ink-900">Dispute filed</div>
                      <div className="text-[11.5px] text-ink-400">{selected.filed_at}</div>
                    </div>
                  </div>
                  {selected.status !== 'Open' && (
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{background:'#c97a1418',color:'#c97a14'}}>
                        <Icon name="RefreshCw" size={12}/>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-semibold text-ink-900">Under review</div>
                        <div className="text-[11.5px] text-ink-400">Assigned to officer</div>
                      </div>
                    </div>
                  )}
                  {selected.status === 'Resolved' && (
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{background:'#22a55918',color:'#22a559'}}>
                        <Icon name="CheckCircle2" size={12}/>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-semibold text-ink-900">Resolved</div>
                        <div className="text-[11.5px] text-ink-400">{selected.resolved_at}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-6 border-t shrink-0" style={{borderColor:'var(--line)'}}>
              <button onClick={() => { toast('Support contacted — reference #' + selected.id); }}
                      className="btn w-full justify-center">
                <Icon name="MessageSquare" size={14}/> Contact support
              </button>
            </div>
          </div>
        </>
      )}

      {/* File dispute modal */}
      {filing && (
        <>
          <div className="fixed inset-0 z-50" style={{background:'rgba(14,24,18,0.5)', backdropFilter:'blur(4px)'}}
               onClick={() => setFiling(false)}/>
          <div className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] rounded-3xl overflow-hidden"
               style={{background:'var(--surface)', border:'1px solid var(--line)', boxShadow:'0 40px 80px -20px rgba(14,24,18,0.4)'}}>

            <div className="flex items-center justify-between px-6 py-5 border-b" style={{borderColor:'var(--line)'}}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:'var(--ink)', color:'#fbf9f0'}}>
                  <Icon name="Scale" size={16}/>
                </div>
                <div>
                  <div className="text-[16px] font-semibold text-ink-900">File a dispute</div>
                  <div className="text-[11.5px] text-ink-400 mt-0.5">Raise a formal objection with the registry</div>
                </div>
              </div>
              <button onClick={() => setFiling(false)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Property</label>
                <div className="relative mt-2">
                  <select className="input-field appearance-none pr-8"
                          value={form.property_id}
                          onChange={e => setForm(f => ({...f, property_id: e.target.value}))}>
                    <option value="">Select a property…</option>
                    {(propertiesData?.data || []).map(p => (
                      <option key={p.id} value={p.id}>{p.address} ({p.uid})</option>
                    ))}
                  </select>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-ink-400">
                    <Icon name="ChevronDown" size={14}/>
                  </span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Dispute type</label>
                <div className="grid grid-cols-3 gap-2.5 mt-2">
                  {['Ownership','Boundary','Tax'].map(t => (
                    <button key={t} type="button"
                            onClick={() => setForm(f => ({...f, type: t}))}
                            className="py-2.5 px-3 rounded-xl text-[13px] font-medium transition-all"
                            style={form.type===t
                              ? {background: TYPE_COLOR[t], color:'#fff', border:`1.5px solid ${TYPE_COLOR[t]}`}
                              : {background:'var(--bg)', border:'1.5px solid var(--line)', color:'var(--ink)'}}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Description</label>
                <textarea className="input-field mt-2 resize-none" rows={4}
                          placeholder="Describe the dispute clearly — include dates, measurements, or any relevant details…"
                          value={form.description}
                          onChange={e => setForm(f => ({...f, description: e.target.value}))}/>
                <div className="text-[11px] text-ink-400 mt-1">{form.description.length} characters (min 10)</div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-ink-600 uppercase tracking-widest">Evidence (optional)</label>
                <label className="flex items-center gap-3 mt-2 p-3 rounded-xl cursor-pointer"
                       style={{ border: `2px dashed ${evidenceFile ? '#22a559' : 'var(--line-2)'}`, background: evidenceFile ? 'var(--leaf-soft)' : 'var(--bg)' }}>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }}
                         onChange={e => setEvidenceFile(e.target.files[0] || null)}/>
                  <Icon name={evidenceFile ? 'FileCheck' : 'Paperclip'} size={16}
                        style={{ color: evidenceFile ? '#22a559' : 'var(--ink-3)', shrink: 0 }}/>
                  <span className="text-[12.5px]" style={{ color: evidenceFile ? '#0f3b22' : 'var(--mute)' }}>
                    {evidenceFile ? evidenceFile.name : 'Attach a photo, PDF, or document…'}
                  </span>
                  {evidenceFile && (
                    <button type="button" onClick={e => { e.preventDefault(); setEvidenceFile(null); }}
                            className="ml-auto text-ink-400 hover:text-rose-600">
                      <Icon name="X" size={13}/>
                    </button>
                  )}
                </label>
              </div>

              {formError && (
                <div className="flex items-center gap-2 text-[12.5px] text-rose-600 px-3 py-2.5 rounded-xl"
                     style={{background:'var(--red-soft)'}}>
                  <Icon name="AlertCircle" size={13}/> {formError}
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button onClick={() => setFiling(false)} className="btn flex-1 justify-center">Cancel</button>
                <button onClick={handleFile} disabled={formBusy} className="btn btn-primary flex-1 justify-center"
                        style={{opacity: formBusy ? 0.7 : 1}}>
                  {formBusy ? 'Filing…' : <><Icon name="Send" size={13}/> Submit dispute</>}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.CitizenDisputes = CitizenDisputes;
