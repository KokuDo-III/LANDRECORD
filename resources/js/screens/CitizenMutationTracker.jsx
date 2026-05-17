import React from 'react';
if (import.meta.hot) import.meta.hot.decline();

const STAGE_STEPS = [
  { key:'submitted', label:'Submitted',       color:'#8a8f82', icon:'FilePlus' },
  { key:'doc',       label:'Doc Review',      color:'#2b6dd0', icon:'FileCheck' },
  { key:'field',     label:'Field Inspection',color:'#22a559', icon:'MapPin' },
  { key:'legal',     label:'Legal Review',    color:'#7a55d6', icon:'Scale' },
  { key:'senior',    label:'Senior Review',   color:'#c97a14', icon:'UserCheck' },
  { key:'approved',  label:'Approved',        color:'#22a559', icon:'CheckCircle2' },
];

function StageTimeline({ stage, rawStage }) {
  const rejected = rawStage === 'Rejected';
  const currentIdx = STAGE_STEPS.findIndex(s => s.key === stage);
  return (
    <div className="flex items-start gap-0 w-full">
      {STAGE_STEPS.map((s, i) => {
        const done   = rejected ? false : i < currentIdx;
        const active = rejected ? false : i === currentIdx;
        const color  = done || active ? s.color : '#d8d2bd';
        return (
          <div key={s.key} className="flex flex-col items-center flex-1">
            <div className="flex items-center w-full">
              {i > 0 && <div className="flex-1 h-0.5" style={{background: done ? s.color : '#e7e2cf'}}/>}
              <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10"
                   style={{background: rejected && i===0 ? '#b53224' : done ? s.color : active ? s.color : 'var(--surface)',
                           border: `2px solid ${rejected && i===0 ? '#b53224' : color}`,
                           boxShadow: active ? `0 0 0 3px ${s.color}30` : 'none'}}>
                {rejected && i === 0
                  ? <Icon name="X" size={12} style={{color:'#fff'}}/>
                  : done
                    ? <Icon name="Check" size={12} style={{color:'#fff'}}/>
                    : active
                      ? <Icon name={s.icon} size={12} style={{color:'#fff'}}/>
                      : <Icon name={s.icon} size={12} style={{color:'#d8d2bd'}}/>
                }
              </div>
              {i < STAGE_STEPS.length - 1 && <div className="flex-1 h-0.5" style={{background: done ? STAGE_STEPS[i+1].color : '#e7e2cf'}}/>}
            </div>
            <div className="text-[9.5px] font-medium mt-1.5 text-center leading-tight"
                 style={{color: active || done ? s.color : '#b8bda9', maxWidth: 56}}>
              {s.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CitizenMutationTracker() {
  const { data, loading } = window.useApi('/api/citizen/mutations', null);
  const [selected, setSelected] = React.useState(null);
  const [tab, setTab] = React.useState('all');
  const { toast, Toasts } = window.useToast();

  if (loading || !data) return (
    <PortalFrame portal="citizen" activeKey="mutations" crumbs={['Citizen', 'My Mutations']}>
      <div className="px-8 py-10 space-y-4 animate-pulse">
        {[0,1,2].map(i => <div key={i} className="card h-28" style={{background:'var(--line)'}}/>)}
      </div>
    </PortalFrame>
  );

  const { mutations } = data;

  const tabs = [
    { key:'all',      label:'All',        count: mutations.length },
    { key:'active',   label:'In Progress', count: mutations.filter(m => !['approved','rejected'].includes(m.stage)).length },
    { key:'approved', label:'Approved',   count: mutations.filter(m => m.stage === 'approved').length },
    { key:'rejected', label:'Rejected',   count: mutations.filter(m => m.rawStage === 'Rejected').length },
  ];

  const filtered = mutations.filter(m => {
    if (tab === 'active')   return !['approved','rejected'].includes(m.stage);
    if (tab === 'approved') return m.stage === 'approved';
    if (tab === 'rejected') return m.rawStage === 'Rejected';
    return true;
  });

  const stageColor = { submitted:'#8a8f82', doc:'#2b6dd0', field:'#22a559', legal:'#7a55d6', senior:'#c97a14', approved:'#22a559', rejected:'#b53224' };

  return (
    <PortalFrame portal="citizen" activeKey="mutations" crumbs={['Citizen', 'My Mutations']}>
      <Toasts/>
      <PageHeader
        eyebrow="Transfer requests"
        title={<>My <span className="display-italic">mutations</span></>}
        subtitle="Track the status of your property transfer requests in real time."
        action={
          <button onClick={() => window.location.href = '/citizen/mutations/new'} className="btn btn-primary">
            <Icon name="Plus" size={14}/> New mutation
          </button>
        }
      />

      <div className="px-8 pb-10 space-y-5">

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-5">
          {[
            { label:'Total mutations',  value: mutations.length,                                                     color:'#2b6dd0', icon:'GitPullRequest' },
            { label:'In progress',      value: mutations.filter(m=>!['approved','rejected'].includes(m.stage)).length, color:'#c97a14', icon:'Clock' },
            { label:'Approved',         value: mutations.filter(m=>m.stage==='approved').length,                     color:'#22a559', icon:'CheckCircle2' },
          ].map((s,i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-1 rounded-t-[18px]" style={{background:s.color}}/>
              <div className="p-5 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                     style={{background:`${s.color}18`, color:s.color}}>
                  <Icon name={s.icon} size={20}/>
                </div>
                <div>
                  <div className="display text-[32px] leading-none" style={{color:s.color}}>{s.value}</div>
                  <div className="text-[12.5px] text-ink-500 mt-1">{s.label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl" style={{background:'var(--surface)', width:'fit-content'}}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-all ${tab===t.key ? 'bg-ink-900 text-[#fbf9f0]' : 'text-ink-500 hover:text-ink-900'}`}>
              {t.label}
              <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${tab===t.key ? 'bg-white/20 text-white' : 'bg-ink-100 text-ink-500'}`}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* Mutations list */}
        {filtered.length === 0 ? (
          <div className="panel flex flex-col items-center py-16 gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{background:'var(--leaf-soft)'}}>
              <Icon name="GitPullRequest" size={22} style={{color:'#22a559'}}/>
            </div>
            <div className="text-center">
              <div className="text-[15px] font-semibold text-ink-900">No mutations found</div>
              <div className="text-[13px] text-ink-400 mt-1">File a new mutation to transfer property ownership.</div>
            </div>
            <button onClick={() => window.location.href = '/citizen/mutations/new'} className="btn btn-primary mt-1">
              <Icon name="Plus" size={14}/> File new mutation
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(m => {
              const isRejected = m.rawStage === 'Rejected';
              const isApproved = m.stage === 'approved';
              const c = stageColor[m.stage] || '#8a8f82';
              return (
                <div key={m.id} className="panel p-5 cursor-pointer hover:shadow-md transition-shadow"
                     onClick={() => setSelected(m)}>
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-[14px] font-bold text-ink-900">{m.id}</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{background:`${c}18`, color:c}}>
                          <span className="inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle" style={{background:c}}/>
                          {m.rawStage}
                        </span>
                        {m.days > 14 && !isApproved && !isRejected && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{background:'var(--red-soft)', color:'var(--red)'}}>
                            SLA BREACH
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] text-ink-500 mt-1">
                        {m.property.address}
                        <span className="font-mono text-[11px] text-ink-400 ml-2">{m.property.uid}</span>
                      </div>
                      <div className="text-[12px] text-ink-400 mt-0.5">
                        {m.from} → {m.to} · Filed {m.filed_at}
                        {m.completed && ` · Completed ${m.completed}`}
                        {!isApproved && !isRejected && ` · ${m.days} days`}
                      </div>
                    </div>
                    <Icon name="ChevronRight" size={16} className="text-ink-300 shrink-0 mt-1"/>
                  </div>

                  {/* Timeline */}
                  {!isRejected && (
                    <div className="pt-2">
                      <StageTimeline stage={m.stage} rawStage={m.rawStage}/>
                    </div>
                  )}
                  {isRejected && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px]"
                         style={{background:'var(--red-soft)', color:'var(--red)'}}>
                      <Icon name="XCircle" size={14}/> This mutation was rejected.
                      <button onClick={e => { e.stopPropagation(); toast('Contact the registry office to appeal this decision.'); }}
                              className="ml-auto text-[11.5px] underline">Appeal?</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail slide-over */}
      {selected && (
        <>
          <div className="fixed inset-0 z-40" style={{background:'rgba(14,24,18,0.4)', backdropFilter:'blur(3px)'}}
               onClick={() => setSelected(null)}/>
          <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] overflow-y-auto flex flex-col"
               style={{background:'var(--bg)', borderLeft:'1px solid var(--line)', boxShadow:'-20px 0 60px rgba(14,24,18,0.15)'}}>
            <div className="flex items-center justify-between px-6 py-5 border-b shrink-0" style={{borderColor:'var(--line)'}}>
              <div>
                <div className="font-mono text-[15px] font-bold text-ink-900">{selected.id}</div>
                <div className="text-[12px] text-ink-400 mt-0.5">Filed {selected.filed_at}</div>
              </div>
              <button onClick={() => setSelected(null)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-ink-500 hover:text-ink-900"
                      style={{border:'1px solid var(--line-2)'}}>
                <Icon name="X" size={13}/>
              </button>
            </div>
            <div className="p-6 space-y-5 flex-1">
              {/* Current status */}
              <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-1">Current stage</div>
                <div className="text-[16px] font-semibold" style={{color: stageColor[selected.stage] || '#8a8f82'}}>
                  {selected.rawStage}
                </div>
                {selected.days > 0 && !['approved','rejected'].includes(selected.stage) && (
                  <div className="text-[12px] text-ink-400 mt-1">{selected.days} days in progress</div>
                )}
              </div>

              {/* Timeline */}
              <div className="p-4 rounded-2xl" style={{background:'var(--surface)'}}>
                <div className="text-[11px] font-bold text-ink-400 uppercase tracking-widest mb-4">Progress</div>
                <StageTimeline stage={selected.stage} rawStage={selected.rawStage}/>
              </div>

              {/* Property + parties */}
              <div className="space-y-3">
                {[
                  ['Property', `${selected.property.address} (${selected.property.uid})`],
                  ['From', selected.from],
                  ['To', selected.to],
                  ['Filed', selected.filed_at],
                  selected.completed && ['Completed', selected.completed],
                ].filter(Boolean).map(([k,v]) => (
                  <div key={k} className="flex justify-between items-start p-3 rounded-xl text-[13px]"
                       style={{background:'var(--surface)'}}>
                    <span className="text-ink-400 shrink-0 mr-4">{k}</span>
                    <span className="font-medium text-ink-900 text-right">{v}</span>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-2xl text-[12.5px] leading-relaxed"
                   style={{background:'var(--amber-soft)', color:'#a85a0c'}}>
                <Icon name="Info" size={13} style={{display:'inline', marginRight:6}}/>
                Transfers are processed by a registry officer. You'll be notified when the stage changes.
              </div>
            </div>
          </div>
        </>
      )}
    </PortalFrame>
  );
}

window.CitizenMutationTracker = CitizenMutationTracker;
