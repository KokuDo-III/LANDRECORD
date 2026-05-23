import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

function AdminEscalations() {
  const { toast, Toasts } = window.useToast();
  const { data, loading }   = window.useApi('/api/admin/escalations', null);
  const [selected, setSelected] = React.useState(null);
  const [note, setNote]         = React.useState('');
  const [actioning, setActioning] = React.useState(false);
  const [rows, setRows]         = React.useState(null);

  React.useEffect(() => {
    if (data?.escalations) setRows(data.escalations);
  }, [data]);

  const resolve = async (action) => {
    if (!selected) return;
    if (!note.trim()) { toast('Add an admin note before resolving', 'error'); return; }
    setActioning(true);
    try {
      const r = await window.apiFetch(`/api/admin/escalations/${selected.mutId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, note }),
      });
      const d = await r.json();
      if (d.success) {
        toast(action === 'override_approve' ? `${selected.id} approved by admin override` : `${selected.id} permanently closed`);
        setRows(prev => prev.filter(r => r.mutId !== selected.mutId));
        setSelected(null);
        setNote('');
      } else {
        toast(d.message || 'Failed', 'error');
      }
    } catch { toast('Action failed', 'error'); }
    setActioning(false);
  };

  const list = rows ?? [];

  if (loading || !rows) return (
    <PortalFrame portal="admin" activeKey="escalations" crumbs={['Operations', 'Escalations']}>
      <div className="px-8 py-10 space-y-3 animate-pulse">
        {[0,1,2,3].map(i => <div key={i} className="card h-16" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  return (
    <PortalFrame portal="admin" activeKey="escalations" crumbs={['Operations', 'Escalations']}>
      <Toasts/>
      <PageHeader
        eyebrow="Officer escalations"
        title={<>Mutation <span className="display-italic">escalations</span></>}
        subtitle={`${list.length} mutation${list.length !== 1 ? 's' : ''} escalated by officers awaiting admin decision.`}
      />

      <div className="px-8 pb-10 flex gap-5 items-start">

        {/* List */}
        <div className="flex-1 min-w-0 panel overflow-hidden">
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--leaf-soft)'}}>
                <Icon name="CheckCircle2" size={24} style={{color:'#22a559'}}/>
              </div>
              <div className="text-[15px] font-semibold text-ink-900">All clear</div>
              <div className="text-[13px] text-ink-400">No escalated mutations pending review.</div>
            </div>
          ) : (
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Mutation ID</th>
                  <th>Property</th>
                  <th>Transferor</th>
                  <th>Escalated by</th>
                  <th>Docs</th>
                  <th>Filed</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map(row => (
                  <tr key={row.mutId}
                      className="cursor-pointer hover:bg-[var(--surface-warm)] transition-colors"
                      style={selected?.mutId===row.mutId?{background:'var(--amber-soft)'}:{}}
                      onClick={()=>{ setSelected(row); setNote(''); }}>
                    <td><span className="font-mono text-[12.5px] font-semibold text-ink-900">{row.id}</span></td>
                    <td>
                      <div className="text-[13px] font-medium text-ink-900">{row.address}</div>
                      <div className="font-mono text-[11px] text-ink-500">{row.uid}</div>
                    </td>
                    <td className="text-ink-900">{row.owner}</td>
                    <td className="text-ink-700">{row.escalated_by}</td>
                    <td>
                      <span className={`font-mono text-[12.5px] font-semibold ${row.docs===0?'text-rose-600':'text-ink-700'}`}>
                        {row.docs} {row.docs===0 && '⚠'}
                      </span>
                    </td>
                    <td className="font-mono text-[12px] text-ink-500">{row.filed}</td>
                    <td className="text-right">
                      <button onClick={e=>{ e.stopPropagation(); setSelected(row); setNote(''); }}
                              className="btn text-[12px] px-2.5 py-1">
                        <Icon name="Eye" size={13}/> Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail panel */}
        {selected ? (
          <div className="w-[400px] shrink-0 panel overflow-hidden flex flex-col" style={{maxHeight:'80vh', position:'sticky', top:24}}>

            <div className="p-5 border-b flex items-start justify-between gap-3" style={{borderColor:'var(--line)'}}>
              <div>
                <div className="font-mono text-[12px] text-ink-500 mb-1">{selected.id}</div>
                <div className="text-[15px] font-bold text-ink-900 leading-tight">{selected.address}</div>
                <div className="font-mono text-[12px] text-ink-500 mt-1">{selected.uid} · {selected.value}</div>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                     style={{background:'#fae0db', color:'#b53224'}}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{background:'#b53224'}}/>
                  Escalated to Admin
                </div>
              </div>
              <button onClick={()=>setSelected(null)} className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                      style={{background:'var(--surface)', border:'1px solid var(--line)'}}>
                <Icon name="X" size={14}/>
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 space-y-4">

              {/* Parties */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label:'Transferor',   value: selected.owner },
                  { label:'Transferee',   value: selected.to },
                  { label:'Est. value',   value: selected.value },
                  { label:'Documents',    value: selected.docs === 0 ? '⚠ None uploaded' : `${selected.docs} attached` },
                ].map(f => (
                  <div key={f.label} className="p-3 rounded-xl" style={{background:'var(--surface-warm)', border:'1px solid var(--line)'}}>
                    <div className="text-[10.5px] text-ink-500 uppercase tracking-wider mb-1">{f.label}</div>
                    <div className={`text-[13px] font-semibold ${f.label==='Documents'&&selected.docs===0?'text-rose-600':'text-ink-900'}`}>{f.value}</div>
                  </div>
                ))}
              </div>

              {/* Officer note */}
              <div className="p-4 rounded-xl" style={{background:'var(--red-soft)', border:'1px solid rgba(181,50,36,0.2)'}}>
                <div className="flex items-center gap-2 mb-2">
                  <Icon name="AlertTriangle" size={13} style={{color:'#b53224'}}/>
                  <span className="text-[11px] font-bold uppercase tracking-wider" style={{color:'#b53224'}}>Officer rejection reason</span>
                </div>
                <div className="text-[13px] text-ink-900 leading-relaxed">
                  {selected.officer_note || 'No reason provided.'}
                </div>
                <div className="text-[11px] text-ink-500 mt-2">Escalated by: {selected.escalated_by}</div>
              </div>

              {/* Admin note */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-500 mb-2">Admin decision note</div>
                <textarea value={note} onChange={e=>setNote(e.target.value)}
                  placeholder="Enter your reason for override approval or permanent closure…"
                  className="w-full text-[12.5px] text-ink-700 leading-relaxed outline-none resize-none rounded-xl p-3"
                  style={{background:'var(--surface)', border:'1px solid var(--line)', minHeight:80}}/>
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 border-t grid grid-cols-2 gap-3" style={{borderColor:'var(--line)', background:'var(--surface-warm)'}}>
              <button onClick={()=>resolve('close')} disabled={actioning}
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold"
                      style={{background:'var(--red-soft)', color:'#b53224', border:'1.5px solid rgba(181,50,36,0.25)'}}>
                <Icon name="XCircle" size={14}/> {actioning?'…':'Permanently Close'}
              </button>
              <button onClick={()=>resolve('override_approve')} disabled={actioning}
                      className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold btn-primary">
                <Icon name="ShieldCheck" size={14}/> {actioning?'…':'Override Approve'}
              </button>
            </div>
          </div>
        ) : (
          <div className="w-[400px] shrink-0 panel flex flex-col items-center justify-center py-16 gap-3"
               style={{position:'sticky', top:24}}>
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--surface)'}}>
              <Icon name="MousePointer" size={22} className="text-ink-400"/>
            </div>
            <div className="text-[14px] font-semibold text-ink-900">Select an escalation</div>
            <div className="text-[12.5px] text-ink-400 text-center px-6">Click a row to review the officer's reason and make a final decision.</div>
          </div>
        )}
      </div>
    </PortalFrame>
  );
}

window.AdminEscalations = AdminEscalations;
