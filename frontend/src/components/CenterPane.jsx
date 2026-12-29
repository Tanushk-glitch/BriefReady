import { useMemo, useState } from 'react'
import { FileEdit, Info, Layers, ShieldAlert } from 'lucide-react'
import SourceTraceView from './SourceTraceView'
import RiskAlertCards from './RiskAlertCards'
import RequirementCard from './RequirementCard'
import EditableBriefPanel from './EditableBriefPanel'
import { getEffectiveStatus } from '../lib/utils'

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed', dot: 'bg-emerald-400' },
  { id: 'unclear', label: 'Unclear', dot: 'bg-amber-400' },
  { id: 'missing', label: 'Missing', dot: 'bg-rose-400' },
  { id: 'risks', label: 'Risks', dot: 'bg-rose-400' },
]

export default function CenterPane({
  project,
  onOverrideRequirement,
  onSaveBrief,
  onOpenReanalyze,
  savingOverride,
  savingBrief,
}) {
  const [filter, setFilter] = useState('all')
  const [activeReqId, setActiveReqId] = useState(null)
  const [showBriefEditor, setShowBriefEditor] = useState(false)

  const counts = useMemo(() => {
    const reqs = project.requirements || []
    return {
      all: reqs.length,
      confirmed: reqs.filter((r) => getEffectiveStatus(r) === 'confirmed').length,
      unclear: reqs.filter((r) => getEffectiveStatus(r) === 'unclear').length,
      missing: reqs.filter((r) => getEffectiveStatus(r) === 'missing').length,
      risks: (project.risks || []).length,
    }
  }, [project.requirements, project.risks])

  const filteredReqs = useMemo(() => {
    const reqs = project.requirements || []
    if (filter === 'all') return reqs
    if (filter === 'risks') return []
    return reqs.filter((r) => getEffectiveStatus(r) === filter)
  }, [project.requirements, filter])

  const handleSelectReqFromTrace = (reqId) => {
    setActiveReqId(reqId)
    if (filter === 'risks') setFilter('all')
    setTimeout(() => {
      const el = document.getElementById(`req-card-${reqId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 60)
  }

  const c = project.completeness

  return (
    <main className="h-full overflow-y-auto px-4 lg:px-5 py-4 space-y-5 min-w-0 bg-[#0B1220]">
      {/* Project Header + Explicitly Heuristic Completeness Bar */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-white truncate">
              {project.title}
            </h1>
            <span className="rounded bg-[#111827] border border-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              v{project.current_version}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {project.client_name ? `Client: ${project.client_name} · ` : ''}
            {c.confirmed_count} confirmed · {c.unclear_count} unclear · {c.missing_count} missing
            {c.overridden_count > 0 ? ` · ${c.overridden_count} overridden` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBriefEditor((v) => !v)}
            className={`br-btn-secondary py-1.5 text-[11px] ${
              showBriefEditor ? 'border-sky-500/50 text-sky-300 bg-sky-500/10' : ''
            }`}
          >
            <FileEdit className="h-3.5 w-3.5" />
            {showBriefEditor ? 'Hide Brief Editor' : 'Edit Brief'}
          </button>
        </div>
      </header>

      {/* Explicitly labeled heuristic coverage bar (never a guarantee!) */}
      <div className="rounded-xl bg-[#0F172A] border border-[#1E293B] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-200">
            <span>{c.label}</span>
            <span
              title={c.disclaimer}
              className="inline-flex items-center gap-1 rounded bg-slate-800 border border-[#1E293B] px-1.5 py-0.5 text-[9.5px] font-medium text-slate-400"
            >
              <Info className="h-2.5 w-2.5" /> Not a guarantee
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-sky-300">{c.score_pct}%</span>
        </div>

        <div className="h-2 w-full rounded-full bg-[#0B1220] overflow-hidden border border-[#1E293B] flex">
          {c.total_count > 0 && (
            <>
              <div
                style={{ width: `${(c.confirmed_count / c.total_count) * 100}%` }}
                className="h-full bg-emerald-400 transition-all duration-300"
                title={`Confirmed: ${c.confirmed_count}`}
              />
              <div
                style={{ width: `${(c.unclear_count / c.total_count) * 100}%` }}
                className="h-full bg-amber-400 transition-all duration-300"
                title={`Unclear: ${c.unclear_count}`}
              />
              <div
                style={{ width: `${(c.missing_count / c.total_count) * 100}%` }}
                className="h-full bg-rose-400/80 transition-all duration-300"
                title={`Missing: ${c.missing_count}`}
              />
            </>
          )}
        </div>

        <p className="text-[10.5px] text-slate-500 leading-snug">{c.disclaimer}</p>
      </div>

      {/* Inline Editable Brief Panel (togglable) */}
      {showBriefEditor && (
        <EditableBriefPanel
          project={project}
          onSaveBrief={onSaveBrief}
          saving={savingBrief}
        />
      )}

      {/* Read-Only Verbatim Source Trace */}
      <SourceTraceView
        rawRequest={project.raw_request}
        requirements={project.requirements}
        vagueTerms={project.vague_terms}
        activeReqId={activeReqId}
        onSelectReq={handleSelectReqFromTrace}
        onOpenReanalyze={onOpenReanalyze}
      />

      {/* Dynamic Risk & Contradiction Engine */}
      {filter !== 'risks' && <RiskAlertCards risks={project.risks} />}

      {/* Intelligence Matrix & Scope */}
      <section className="space-y-3 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
            <Layers className="h-4 w-4 text-sky-400" />
            Intelligence Matrix &amp; Scope
          </h2>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0F172A] border border-[#1E293B] p-1">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1E293B] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} />}
                  {tab.label}
                  <span className="font-mono text-[10px] text-slate-500">
                    {counts[tab.id]}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {filter === 'risks' ? (
          project.risks && project.risks.length > 0 ? (
            <RiskAlertCards risks={project.risks} />
          ) : (
            <div className="br-panel p-6 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-emerald-400" />
              No contradictions or risk alerts flagged for this request.
            </div>
          )
        ) : filteredReqs.length === 0 ? (
          <div className="br-panel p-6 text-center text-xs text-slate-400">
            No items match the <strong className="text-slate-200">{filter}</strong> filter.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredReqs.map((req) => (
              <RequirementCard
                key={req.id}
                requirement={req}
                isHighlighted={activeReqId === req.id}
                onSelect={setActiveReqId}
                onOverride={onOverrideRequirement}
                savingOverride={savingOverride}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
