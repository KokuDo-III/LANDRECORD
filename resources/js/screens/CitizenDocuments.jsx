import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

const TYPE_COLORS = {
  'Deed':                   '#2b6dd0',
  'Survey Map':             '#22a559',
  'Tax Receipt':            '#c97a14',
  'NOC':                    '#7a55d6',
  'Encumbrance Certificate':'#8a8f82',
};

function CitizenDocuments() {
  const { data, loading } = window.useApi('/api/citizen/documents', null);
  const [tab, setTab]     = React.useState('all');
  const [search, setSearch] = React.useState('');
  const { toast, Toasts } = window.useToast();

  if (loading || !data) return (
    <PortalFrame portal="citizen" activeKey="documents" crumbs={['Citizen', 'Documents']}>
      <div className="px-8 py-10 space-y-4 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-16" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const { documents } = data;

  const tabs = [
    { key: 'all',      label: 'All',      count: documents.length },
    { key: 'Verified', label: 'Verified', count: documents.filter(d => d.status === 'Verified').length },
    { key: 'Pending',  label: 'Pending',  count: documents.filter(d => d.status === 'Pending').length },
  ];

  const filtered = documents.filter(d => {
    if (tab !== 'all' && d.status !== tab) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return d.name.toLowerCase().includes(q) || d.type.toLowerCase().includes(q) || (d.property?.address || '').toLowerCase().includes(q);
    }
    return true;
  });

  const fmtSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <PortalFrame portal="citizen" activeKey="documents" crumbs={['Citizen', 'Documents']}>
      <Toasts/>
      <PageHeader
        eyebrow="Your files"
        title={<>Property <span className="display-italic">documents</span></>}
        subtitle="All documents linked to your registered properties."
        action={
          <button onClick={() => { window.downloadCSV('my_documents.csv', filtered.map(d => ({ name: d.name, type: d.type, status: d.status, property: d.property?.uid, date: d.date }))); toast('Documents exported'); }}
                  className="btn">
            <Icon name="Download" size={14}/> Export
          </button>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { label: 'Total Documents', value: documents.length,                                         color: '#2b6dd0', icon: 'FileText' },
            { label: 'Verified',        value: documents.filter(d=>d.status==='Verified').length,        color: '#22a559', icon: 'ShieldCheck' },
            { label: 'Awaiting Review', value: documents.filter(d=>d.status==='Pending').length,         color: '#c97a14', icon: 'Clock' },
          ].map((s, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 rounded-t-[18px]" style={{background: s.color}}/>
              <div className="p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`, color: s.color}}>
                  <Icon name={s.icon} size={20}/>
                </div>
                <div>
                  <div className="display text-[32px] leading-none" style={{color: s.color}}>{s.value}</div>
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
            <input className="input-field pl-9 w-64 text-[13px]" placeholder="Search documents…"
                   value={search} onChange={e => setSearch(e.target.value)}/>
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"><Icon name="Search" size={14}/></span>
          </div>
        </div>

        {/* Documents table */}
        <div className="panel overflow-hidden">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-16 gap-3">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{background:'var(--surface)'}}>
                <Icon name="FileX" size={22} className="text-ink-400"/>
              </div>
              <div className="text-[13px] text-ink-400">No documents found</div>
            </div>
          ) : (
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Document</th><th>Type</th><th>Property</th><th>Size</th><th>Date</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(d => (
                  <tr key={d.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                             style={{background:`${TYPE_COLORS[d.type]||'#8a8f82'}18`, color: TYPE_COLORS[d.type]||'#8a8f82'}}>
                          <Icon name="FileText" size={14}/>
                        </div>
                        <span className="text-[13px] font-medium text-ink-900 truncate max-w-[180px]">{d.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="text-[12px] font-medium px-2 py-1 rounded-lg"
                            style={{background:`${TYPE_COLORS[d.type]||'#8a8f82'}18`, color: TYPE_COLORS[d.type]||'#5a665b'}}>
                        {d.type}
                      </span>
                    </td>
                    <td>
                      <div className="text-[13px] text-ink-900 font-medium truncate max-w-[140px]">{d.property?.address || '—'}</div>
                      <div className="font-mono text-[10.5px] text-ink-400">{d.property?.uid || '—'}</div>
                    </td>
                    <td className="font-mono text-[12.5px] text-ink-600">{fmtSize(d.size)}</td>
                    <td className="text-[12.5px] text-ink-500">{d.date}</td>
                    <td><StatusBadge status={d.status === 'Verified' ? 'verified' : 'pending'}/></td>
                    <td className="text-right">
                      <button onClick={() => { toast(`Downloading ${d.name}…`); }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-ink-600 hover:text-ink-900 hover:bg-ink-50 transition-colors"
                              style={{border:'1px solid var(--line)'}}>
                        <Icon name="Download" size={12}/> Download
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </PortalFrame>
  );
}

window.CitizenDocuments = CitizenDocuments;
