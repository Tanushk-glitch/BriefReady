import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileDown,
  FileText,
  GitBranch,
  HelpCircle,
  History,
  LayoutGrid,
  SearchCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import SourceTraceView from './SourceTraceView'
import RiskAlertCards from './RiskAlertCards'
import RequirementCard from './RequirementCard'
import ClarificationPanel from './ClarificationPanel'
import EditableBriefPanel from './EditableBriefPanel'
import DeliverablesPanel from './DeliverablesPanel'
import HistoryPanel from './HistoryPanel'
import { PROJECT_STATUS_META } from '../lib/constants'
import { formatDateTime, getEffectiveStatus, validateGithubRepoUrl } from '../lib/utils'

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
  const [repoEditorOpen, setRepoEditorOpen] = useState(false)
  const [repoUrlInput, setRepoUrlInput] = useState(project.repo_context?.repo_url || '')
  const [repoBranchInput, setRepoBranchInput] = useState(project.repo_context?.branch || '')

  const repoCheck = validateGithubRepoUrl(repoUrlInput)
  const repoCtx = project.repo_context || null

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5 br-fade-in">
      {/* Top Breadcrumb + Actions */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7A7A7] hover:text-[#F9F9F9] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All projects
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isDemo && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C3AB]/30 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#D9C3AB]">
                <Sparkles className="h-3 w-3 text-[#E85002]" />
                DEMO · READ-ONLY
              </span>
            )}
            <button
              type="button"
              disabled={!!exportingFormat}
              onClick={() => onExport('pdf')}
              className="br-btn-primary py-1.5 px-3.5 text-xs"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
            {!isDemo && (
              <button
                type="button"
                onClick={onDeleteRequest}
                aria-label="Delete project"
                className="br-btn-secondary py-1.5 px-2.5 text-rose-300 hover:bg-rose-500/15 hover:border-rose-500/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F9F9F9]">
                {project.title}
              </h1>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${projStatus.badge}`}>
                {projStatus.label}
              </span>
              {repoCtx?.status === 'linked' && (
                <a
                  href={repoCtx.repo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                >
                  <GitBranch className="h-3 w-3" />
                  {repoCtx.repo_slug}
                  {repoCtx.branch ? `@${repoCtx.branch}` : ''}
                  <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                </a>
              )}
              {repoCtx && repoCtx.status !== 'linked' && (
                <span
                  title={repoCtx.status_detail}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200"
                >
                  <GitBranch className="h-3 w-3" />
                  {repoCtx.repo_slug || 'Repo'}: {repoCtx.status}
                </span>
              )}
            </div>
            <p className="text-xs text-[#646464]">
              {project.client_name || 'Client name not set'} ·{' '}
              <span className="font-mono font-semibold text-[#D9C3AB]">v{project.current_version}</span> ·
              Updated {formatDateTime(project.updated_at)}
            </p>
          </div>

          {!isDemo && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRepoUrlInput(repoCtx?.repo_url || '')
                  setRepoBranchInput(repoCtx?.branch || '')
                  setRepoEditorOpen((prev) => !prev)
                }}
                className="br-btn-secondary py-1.5 px-3 text-xs"
              >
                <GitBranch className="h-3.5 w-3.5 text-[#E85002]" />
                {repoCtx?.repo_slug ? 'Change Repo' : 'Add Repo for Reference'}
              </button>
              {repoCtx?.repo_slug && (
                <button
                  type="button"
                  disabled={savingBrief}
                  onClick={() =>
                    onSaveBrief({
                      clear_repo: true,
                      change_summary: `Unlinked reference repo ${repoCtx.repo_slug}`,
                      save_version: false,
                    })
                  }
                  aria-label="Remove reference repository"
                  title="Remove reference repository"
                  className="br-btn-secondary py-1.5 px-2.5 text-xs text-[#A7A7A7] hover:text-rose-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Inline Reference Repo Editor Drawer */}
        {repoEditorOpen && !isDemo && (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!repoCheck.valid) return
              await onSaveBrief({
                repo_url: repoUrlInput.trim() || undefined,
                repo_branch: repoBranchInput.trim() || undefined,
                clear_repo: !repoUrlInput.trim(),
                change_summary: repoUrlInput.trim()
                  ? `Linked reference repo ${repoCheck.slug}`
                  : 'Cleared reference repository',
                save_version: false,
              })
              setRepoEditorOpen(false)
            }}
            className="br-glass-inner p-3.5 space-y-2.5 br-fade-in"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F9F9F9]">
                Attach GitHub Reference Repository
              </span>
              <button
                type="button"
                onClick={() => setRepoEditorOpen(false)}
                className="text-[#646464] hover:text-[#F9F9F9]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid sm:grid-cols-[1fr_150px_auto] gap-2">
              <input
                type="url"
                value={repoUrlInput}
                onChange={(e) => setRepoUrlInput(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="br-input py-1.5 text-xs font-mono"
              />
              <input
                type="text"
                value={repoBranchInput}
                onChange={(e) => setRepoBranchInput(e.target.value)}
                placeholder="Branch (main)"
                className="br-input py-1.5 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={savingBrief || !repoCheck.valid}
                className="br-btn-primary py-1.5 px-3.5 text-xs"
              >
                {savingBrief ? 'Saving…' : 'Link Repo'}
              </button>
            </div>
            {!repoCheck.valid && (
              <p className="text-[11px] text-rose-300">{repoCheck.error}</p>
            )}
          </form>
        )}

        {/* Glass Navigation Segmented Pill Bar */}
        <div
          role="tablist"
          aria-label="Project sections"
          className="br-glass rounded-full p-1 flex items-center gap-1 overflow-x-auto"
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
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E85002] text-[#F9F9F9]'
                    : 'text-[#A7A7A7] hover:bg-white/[0.06] hover:text-[#F9F9F9]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {badge !== null && (
                  <span
                    className={`rounded-md px-1.5 py-0.2 font-mono text-[10px] font-bold tabular-nums ${
                      isActive ? 'bg-black/30 text-[#F9F9F9]' : 'bg-white/[0.08] text-[#D9C3AB]'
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
        <div className="space-y-5">
          <div className="br-glass p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#F9F9F9]">Brief clarity summary</h2>
                <p className="text-xs text-[#A7A7A7] max-w-2xl">
                  {c.disclaimer ||
                    'Indicative coverage based on confirmed vs. unclear/missing fields. It does not guarantee project readiness or delivery outcomes.'}
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-2xl sm:text-3xl font-bold font-mono text-[#F9F9F9] tabular-nums">
                  {c.score_pct}%
                </div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#D9C3AB]">
                  Indicative coverage
                </div>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden flex">
              <div
                style={{ width: `${(counts.confirmed / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-emerald-400"
              />
              <div
                style={{ width: `${(counts.unclear / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-amber-400"
              />
              <div
                style={{ width: `${(counts.missing / Math.max(counts.all, 1)) * 100}%` }}
                className="bg-rose-400"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                <div className="text-xl font-bold font-mono text-emerald-300 tabular-nums">
                  {counts.confirmed}
                </div>
                <div className="text-xs font-medium text-emerald-200/80">Confirmed</div>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5">
                <div className="text-xl font-bold font-mono text-amber-300 tabular-nums">
                  {counts.unclear}
                </div>
                <div className="text-xs font-medium text-amber-200/80">Needs clarification</div>
              </div>
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5">
                <div className="text-xl font-bold font-mono text-rose-300 tabular-nums">
                  {counts.missing}
                </div>
                <div className="text-xs font-medium text-rose-200/80">Missing info</div>
              </div>
              <div className="rounded-xl border border-[#333333] bg-white/[0.04] p-3.5">
                <div className="text-xl font-bold font-mono text-[#D9C3AB] tabular-nums">
                  {completedDeliverables}/{deliverables.length}
                </div>
                <div className="text-xs font-medium text-[#A7A7A7]">Deliverables done</div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => onTabChange('analysis')}
              className="br-glass p-4 text-left hover:border-[#E85002]/60 hover:bg-white/[0.06] transition-colors space-y-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="text-sm font-bold text-[#F9F9F9]">
                Review {counts.unclear + counts.missing} gaps
              </div>
              <p className="text-xs text-[#A7A7A7] leading-relaxed">
                Inspect highlighted quotes, vague language, and flagged scope risks.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('clarification')}
              className="br-glass p-4 text-left hover:border-[#E85002]/60 hover:bg-white/[0.06] transition-colors space-y-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E85002]/15 border border-[#E85002]/30 text-[#E85002]">
                <HelpCircle className="h-4 w-4" />
              </span>
              <div className="text-sm font-bold text-[#F9F9F9]">
                Ask {pendingQuestions} pending questions
              </div>
              <p className="text-xs text-[#A7A7A7] leading-relaxed">
                Copy client-ready questions and track answers as they arrive.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('brief')}
              className="br-glass p-4 text-left hover:border-[#E85002]/60 hover:bg-white/[0.06] transition-colors space-y-2"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="text-sm font-bold text-[#F9F9F9]">Edit &amp; export brief</div>
              <p className="text-xs text-[#A7A7A7] leading-relaxed">
                Refine objectives, responsibilities, and download a PDF or Markdown copy.
              </p>
            </button>
          </div>

          <section className="br-glass p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#A7A7A7]">
                Original client request (verbatim)
              </h2>
              {!isDemo && (
                <button
                  type="button"
                  onClick={onOpenReanalyze}
                  className="text-xs font-semibold text-[#E85002] hover:text-[#F16001] transition-colors"
                >
                  Edit &amp; re-analyze
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#F9F9F9] whitespace-pre-wrap leading-relaxed bg-black/50 border border-[#333333] rounded-xl p-4">
              {project.raw_request}
            </p>
          </section>

          {repoCtx && (
            <section className="br-glass p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-[#E85002]" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#A7A7A7]">
                    Reference Repository Context
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-[#D9C3AB]">
                  {repoCtx.status_detail}
                </span>
              </div>
              {repoCtx.status === 'linked' && (
                <div className="space-y-2.5 text-xs">
                  {repoCtx.description && (
                    <p className="text-[#A7A7A7]">{repoCtx.description}</p>
                  )}
                  {repoCtx.detected_stack?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#646464] font-mono text-[11px]">Stack:</span>
                      {repoCtx.detected_stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10.5px] text-[#F9F9F9]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                  {repoCtx.file_paths?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#646464] font-mono text-[11px]">Key files:</span>
                      {repoCtx.file_paths.slice(0, 8).map((fp) => (
                        <span
                          key={fp}
                          className="rounded-md border border-[#333333] bg-black/50 px-2 py-0.5 font-mono text-[10.5px] text-[#D9C3AB]"
                        >
                          {fp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 2: Analysis (Split-Pane Source Trace + Risks/Requirements) */}
      {activeTab === 'analysis' && (
        <div className="space-y-5">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-4 items-start">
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

          <section className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#F9F9F9]">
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
                    className={`rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
                      reqFilter === chip.id
                        ? 'border-[#E85002] bg-[#E85002] text-[#F9F9F9]'
                        : 'border-[#333333] bg-white/[0.04] text-[#A7A7A7] hover:bg-white/[0.08] hover:text-[#F9F9F9]'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredReqs.length === 0 ? (
              <div className="br-glass p-6 text-center text-xs sm:text-sm text-[#A7A7A7]">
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
