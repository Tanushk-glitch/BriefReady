import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  FileText,
  HelpCircle,
  History,
  LayoutGrid,
  SearchCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import SourceTraceView from './SourceTraceView'
import RiskAlertCards from './RiskAlertCards'
import RequirementCard from './RequirementCard'
import ClarificationPanel from './ClarificationPanel'
import EditableBriefPanel from './EditableBriefPanel'
import DeliverablesPanel from './DeliverablesPanel'
import HistoryPanel from './HistoryPanel'
import { PROJECT_STATUS_META } from '../lib/constants'
import { formatDateTime, getEffectiveStatus } from '../lib/utils'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'analysis', label: 'Analysis', icon: SearchCheck },
  { id: 'clarification', label: 'Clarification', icon: HelpCircle },
  { id: 'brief', label: 'Project Brief', icon: FileText },
  { id: 'deliverables', label: 'Deliverables', icon: ClipboardCheck },
  { id: 'history', label: 'History', icon: History },
]

export default function ProjectWorkspace({
  project,
  activeTab,
  onTabChange,
  isDemo,
  onBack,
  onOpenReanalyze,
  onDeleteRequest,
  onOverrideRequirement,
  onSaveAnswer,
  onSaveBrief,
  onToggleDeliverable,
  onAddDeliverable,
  onUpdateDeliverable,
  onDeleteDeliverable,
  onExport,
  savingOverride,
  savingBrief,
  exportingFormat,
}) {
  const [reqFilter, setReqFilter] = useState('all')
  const [activeReqId, setActiveReqId] = useState(null)

  const requirements = project.requirements || []
  const questions = project.clarification_questions || []
  const deliverables = project.deliverables || []
  const c = project.completeness || {
    score_pct: 0,
    confirmed_count: 0,
    unclear_count: 0,
    missing_count: 0,
    total_count: 0,
    disclaimer: '',
  }

  const counts = useMemo(() => {
    const out = { all: requirements.length, confirmed: 0, unclear: 0, missing: 0 }
    for (const r of requirements) {
      const s = getEffectiveStatus(r)
      if (s === 'confirmed') out.confirmed += 1
      else if (s === 'unclear') out.unclear += 1
      else out.missing += 1
    }
    return out
  }, [requirements])

  const filteredReqs = useMemo(() => {
    if (reqFilter === 'all') return requirements
    return requirements.filter((r) => getEffectiveStatus(r) === reqFilter)
  }, [requirements, reqFilter])

  const pendingQuestions = questions.filter((q) => !q.answered).length
  const completedDeliverables = deliverables.filter((d) => d.completed).length
  const projStatus =
    PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.needs_clarification

  const handleSelectReqFromTrace = (reqId) => {
    setReqFilter('all')
    setActiveReqId(reqId)
    setTimeout(() => {
      const el = document.getElementById(`req-card-${reqId}`)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-6 br-fade-in">
      {/* Top Breadcrumb + Actions */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#777087] hover:text-[#302B46] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            All projects
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isDemo && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCCCF5] bg-[#F4EFFC] px-3 py-1 text-xs font-bold text-[#4A317A]">
                <Sparkles className="h-3.5 w-3.5 text-[#6B4CB0]" />
                DEMO MODE · READ-ONLY
              </span>
            )}
            <button
              type="button"
              disabled={!!exportingFormat}
              onClick={() => onExport('pdf')}
              className="br-btn-primary py-2 text-xs sm:text-sm"
            >
              <FileDown className="h-4 w-4 text-[#F4BBD0]" />
              {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
            {!isDemo && (
              <button
                type="button"
                onClick={onDeleteRequest}
                aria-label="Delete project"
                className="br-btn-secondary py-2 px-3 text-[#7D2949] hover:bg-[#FDF0F5] hover:border-[#F0B4CA]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#302B46]">
                {project.title}
              </h1>
              <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${projStatus.badge}`}>
                {projStatus.label}
              </span>
            </div>
            <p className="text-sm text-[#777087]">
              {project.client_name || 'Client name not set'} · Version{' '}
              <span className="font-mono font-semibold text-[#4A317A]">v{project.current_version}</span> · Updated{' '}
              {formatDateTime(project.updated_at)}
            </p>
          </div>
        </div>

        {/* Rounded Pastel Navigation Pill Bar */}
        <div
          role="tablist"
          aria-label="Project sections"
          className="br-card rounded-full p-1.5 flex items-center gap-1 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            let badge = null
            if (tab.id === 'clarification' && pendingQuestions > 0) badge = pendingQuestions
            if (tab.id === 'analysis' && project.risks?.length > 0) badge = project.risks.length
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FDF0F5] to-[#F4EFFC] text-[#302B46] border border-[#F0CFE0] shadow-sm'
                    : 'text-[#777087] hover:bg-[#FAF7FD] hover:text-[#302B46] border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-[#B0456E]' : ''}`} />
                <span>{tab.label}</span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      isActive ? 'bg-[#F4BBD0] text-[#5C1A35]' : 'bg-[#F4EFFC] text-[#4A317A]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="br-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#302B46]">Brief clarity summary</h2>
                <p className="text-xs sm:text-sm text-[#777087] max-w-2xl">
                  {c.disclaimer ||
                    'Indicative coverage based on confirmed vs. unclear/missing fields. It does not guarantee project readiness or delivery outcomes.'}
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-3xl font-bold text-[#302B46] tabular-nums">
                  {c.score_pct}%
                </div>
                <div className="text-xs font-semibold text-[#4A317A]">Indicative coverage</div>
              </div>
            </div>

            <div className="h-3 w-full rounded-full bg-[#F4EFFC] overflow-hidden flex">
              <div
                style={{ width: `${(counts.confirmed / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-[#78C7A5]"
              />
              <div
                style={{ width: `${(counts.unclear / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-[#F5B091]"
              />
              <div
                style={{ width: `${(counts.missing / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-[#E892B3]"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-[#B6E0CC] bg-[#EEF8F3] p-4">
                <div className="text-2xl font-bold text-[#1E5640] tabular-nums">{counts.confirmed}</div>
                <div className="text-xs font-semibold text-[#2D6E54]">Confirmed</div>
              </div>
              <div className="rounded-2xl border border-[#F7C5AE] bg-[#FFF1EA] p-4">
                <div className="text-2xl font-bold text-[#7C3A20] tabular-nums">{counts.unclear}</div>
                <div className="text-xs font-semibold text-[#8C4527]">Needs clarification</div>
              </div>
              <div className="rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] p-4">
                <div className="text-2xl font-bold text-[#7D2949] tabular-nums">{counts.missing}</div>
                <div className="text-xs font-semibold text-[#8C3355]">Missing info</div>
              </div>
              <div className="rounded-2xl border border-[#C4D8F6] bg-[#EFF5FD] p-4">
                <div className="text-2xl font-bold text-[#254A7C] tabular-nums">
                  {completedDeliverables}/{deliverables.length}
                </div>
                <div className="text-xs font-semibold text-[#2F5991]">Deliverables done</div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onTabChange('analysis')}
              className="br-card rounded-3xl p-5 text-left hover:border-[#F7C5AE] transition-colors space-y-2.5"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF1EA] text-[#D97A52]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div className="text-sm font-bold text-[#302B46]">Review {counts.unclear + counts.missing} gaps</div>
              <p className="text-xs text-[#777087] leading-relaxed">
                Inspect highlighted quotes, vague language, and flagged scope risks.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('clarification')}
              className="br-card rounded-3xl p-5 text-left hover:border-[#C4D8F6] transition-colors space-y-2.5"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EFF5FD] text-[#254A7C]">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div className="text-sm font-bold text-[#302B46]">Ask {pendingQuestions} pending questions</div>
              <p className="text-xs text-[#777087] leading-relaxed">
                Copy client-ready questions and track answers as they arrive.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('brief')}
              className="br-card rounded-3xl p-5 text-left hover:border-[#B6E0CC] transition-colors space-y-2.5"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF8F3] text-[#1E5640]">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="text-sm font-bold text-[#302B46]">Edit &amp; export brief</div>
              <p className="text-xs text-[#777087] leading-relaxed">
                Refine objectives, responsibilities, and download a PDF or Markdown copy.
              </p>
            </button>
          </div>

          <section className="br-card rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#302B46]">Original client request (verbatim)</h2>
              {!isDemo && (
                <button
                  type="button"
                  onClick={onOpenReanalyze}
                  className="text-xs font-bold text-[#4A317A] hover:text-[#302B46] transition-colors"
                >
                  Edit &amp; re-analyze
                </button>
              )}
            </div>
            <p className="text-sm text-[#302B46] whitespace-pre-wrap leading-relaxed bg-[#FAF8FC] border border-[#EAE4F2] rounded-2xl p-4">
              {project.raw_request}
            </p>
          </section>
        </div>
      )}

      {/* TAB 2: Analysis */}
      {activeTab === 'analysis' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6 items-start">
            <SourceTraceView
              rawRequest={project.raw_request}
              requirements={requirements}
              vagueTerms={project.vague_terms}
              activeReqId={activeReqId}
              onSelectReq={handleSelectReqFromTrace}
              onOpenReanalyze={onOpenReanalyze}
              readOnly={isDemo}
            />
            <RiskAlertCards risks={project.risks} />
          </div>

          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#302B46]">
                Extracted requirements &amp; missing details
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
                  { id: 'unclear', label: `Unclear (${counts.unclear})` },
                  { id: 'missing', label: `Missing (${counts.missing})` },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setReqFilter(chip.id)}
                    className={`rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                      reqFilter === chip.id
                        ? 'border-[#302B46] bg-[#302B46] text-white'
                        : 'border-[#EAE4F2] bg-white/90 text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredReqs.length === 0 ? (
              <div className="br-card rounded-3xl p-8 text-center text-sm text-[#777087]">
                No requirements match this filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReqs.map((req) => (
                  <RequirementCard
                    key={req.id}
                    requirement={req}
                    isHighlighted={req.id === activeReqId}
                    onSelect={setActiveReqId}
                    onOverride={onOverrideRequirement}
                    savingOverride={savingOverride}
                    readOnly={isDemo}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: Clarification */}
      {activeTab === 'clarification' && (
        <ClarificationPanel
          project={project}
          onSaveAnswer={onSaveAnswer}
          readOnly={isDemo}
        />
      )}

      {/* TAB 4: Project Brief */}
      {activeTab === 'brief' && (
        <EditableBriefPanel
          project={project}
          onSaveBrief={onSaveBrief}
          onExport={onExport}
          saving={savingBrief}
          exportingFormat={exportingFormat}
          readOnly={isDemo}
        />
      )}

      {/* TAB 5: Deliverables */}
      {activeTab === 'deliverables' && (
        <DeliverablesPanel
          deliverables={deliverables}
          onToggle={onToggleDeliverable}
          onAdd={onAddDeliverable}
          onUpdate={onUpdateDeliverable}
          onDelete={onDeleteDeliverable}
          readOnly={isDemo}
        />
      )}

      {/* TAB 6: History */}
      {activeTab === 'history' && (
        <HistoryPanel
          versions={project.versions || []}
          currentVersion={project.current_version}
        />
      )}
    </div>
  )
}
