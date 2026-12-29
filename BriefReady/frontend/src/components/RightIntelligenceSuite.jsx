import { useMemo, useState } from 'react'
import {
  Check,
  CheckSquare,
  Copy,
  FileCode2,
  FileDown,
  Plus,
  Share2,
} from 'lucide-react'
import RequirementCard from './RequirementCard'
import EditableBriefPanel from './EditableBriefPanel'
import { PRIORITY_META, STATUS_META } from '../lib/constants'
import { copyToClipboard, getEffectiveStatus } from '../lib/utils'

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed', dot: 'bg-[#34D399]' },
  { id: 'unclear', label: 'Unclear', dot: 'bg-[#F59E0B]' },
  { id: 'missing', label: 'Missing', dot: 'bg-[#F43F5E]' },
]

export default function RightIntelligenceSuite({
  project,
  activeTab,
  onTabChange,
  activeReqId,
  onSelectReq,
  onOverrideRequirement,
  onSaveBrief,
  onToggleDeliverable,
  onAddDeliverable,
  onExport,
  onShare,
  savingOverride,
  savingBrief,
  exportingFormat,
}) {
  const [filter, setFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [newDelTitle, setNewDelTitle] = useState('')
  const [addingDel, setAddingDel] = useState(false)

  const requirements = project.requirements || []
  const questions = project.clarification_questions || []
  const deliverables = project.deliverables || []

  const counts = useMemo(() => {
    return {
      all: requirements.length,
      confirmed: requirements.filter((r) => getEffectiveStatus(r) === 'confirmed').length,
      unclear: requirements.filter((r) => getEffectiveStatus(r) === 'unclear').length,
      missing: requirements.filter((r) => getEffectiveStatus(r) === 'missing').length,
    }
  }, [requirements])

  const filteredReqs = useMemo(() => {
    if (filter === 'all') return requirements
    return requirements.filter((r) => getEffectiveStatus(r) === filter)
  }, [requirements, filter])

  const completedCount = deliverables.filter((d) => d.completed).length
  const progressPct =
    deliverables.length > 0 ? Math.round((completedCount / deliverables.length) * 100) : 0

  const handleCopyOne = async (q) => {
    const ok = await copyToClipboard(q.question)
    if (ok) {
      setCopiedId(q.id)
      setTimeout(() => setCopiedId(null), 1600)
    }
  }

  const handleCopyAll = async () => {
    if (questions.length === 0) return
    const text = [
      `Hi team, before finalizing scope for "${project.title}", could you clarify these points?`,
      '',
      ...questions.map(
        (q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
      ),
    ].join('\n')
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1800)
    }
  }

  const handleShareQuestions = async () => {
    const ok = await onShare()
    if (ok) {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 1800)
    }
  }

  const handleAddDeliverable = async (e) => {
    e.preventDefault()
    if (!newDelTitle.trim()) return
    setAddingDel(true)
    try {
      await onAddDeliverable({
        title: newDelTitle.trim(),
        category: 'Custom',
        description: 'Added manually during brief review.',
      })
      setNewDelTitle('')
    } finally {
      setAddingDel(false)
    }
  }

  const c = project.completeness

  return (
    <section className="flex flex-col h-full rounded-lg border border-[#24212C] bg-[#131217] overflow-hidden min-h-0">
      {/* Single Clean Segmented Tab Bar */}
      <div className="px-4 pt-3 pb-0 border-b border-[#24212C] bg-[#131217] flex items-center gap-1 overflow-x-auto shrink-0">
        {[
          { id: 'requirements', label: 'Requirements Matrix' },
          { id: 'questions', label: `Clarification Questions (${questions.length})` },
          { id: 'brief', label: 'Brief & Checklist' },
        ].map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-[#F5F3EF]'
                  : 'text-[#9E99A8] hover:text-[#F5F3EF]'
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E07A5F]" />
              )}
            </button>
          )
        })}
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* TAB 1: Requirements Matrix */}
        {activeTab === 'requirements' && (
          <div>
            {/* Filter Chips */}
            <div className="px-4 py-2.5 border-b border-[#24212C] bg-[#0C0B0E]/40 flex flex-wrap items-center gap-1.5">
              {FILTER_CHIPS.map((chip) => {
                const isActive = filter === chip.id
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setFilter(chip.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      isActive
                        ? 'border-[#E07A5F]/55 bg-[#E07A5F]/10 text-[#F5F3EF]'
                        : 'border-[#24212C] bg-[#131217] text-[#9E99A8] hover:text-[#F5F3EF] hover:bg-[#1A1821]'
                    }`}
                  >
                    {chip.dot && <span className={`h-1.5 w-1.5 rounded-full ${chip.dot}`} />}
                    <span>{chip.label}</span>
                    <span className="font-mono tabular-nums text-[10px] text-[#6B6678]">
                      {counts[chip.id]}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Flat Hairline-Divided Rows */}
            {filteredReqs.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-[#9E99A8]">
                No requirements match the selected filter.
              </div>
            ) : (
              <div className="divide-y divide-[#24212C]">
                {filteredReqs.map((req) => (
                  <RequirementCard
                    key={req.id}
                    requirement={req}
                    isHighlighted={req.id === activeReqId}
                    onSelect={onSelectReq}
                    onOverride={onOverrideRequirement}
                    savingOverride={savingOverride}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Clarification Questions */}
        {activeTab === 'questions' && (
          <div>
            {/* Header Actions */}
            <div className="px-4 py-2.5 border-b border-[#24212C] bg-[#0C0B0E]/40 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#9E99A8]">
                Prioritised, client-specific questions anchored to scope gaps
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareQuestions}
                  className="br-btn-secondary py-1 px-2.5 text-[11px]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3 w-3 text-[#34D399]" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3 w-3 text-[#A78BFA]" />
                      Client Share Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  disabled={questions.length === 0}
                  className="br-btn-secondary py-1 px-2.5 text-[11px]"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3 w-3 text-[#34D399]" />
                      Copied All
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3 text-[#E07A5F]" />
                      Copy All for Client
                    </>
                  )}
                </button>
              </div>
            </div>

            {questions.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-[#9E99A8]">
                No open clarification questions flagged.
              </div>
            ) : (
              <div className="divide-y divide-[#24212C]">
                {questions.map((q, idx) => {
                  const prio = PRIORITY_META[q.priority] || PRIORITY_META.medium
                  const isCopied = copiedId === q.id
                  return (
                    <div
                      key={q.id}
                      className="px-4 py-3.5 hover:bg-[#1A1821]/70 transition-colors space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-semibold text-[#E07A5F]">
                            Q{idx + 1}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${prio.badge}`}
                          >
                            {prio.label}
                          </span>
                          {q.related_field && (
                            <span className="rounded border border-[#24212C] bg-[#0C0B0E] px-1.5 py-0.5 text-[10px] text-[#9E99A8]">
                              {q.related_field}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyOne(q)}
                          className="shrink-0 inline-flex items-center gap-1 rounded border border-[#24212C] bg-[#0C0B0E] hover:bg-[#1A1821] px-2 py-0.5 text-[10.5px] text-[#9E99A8] hover:text-[#F5F3EF] transition-colors"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3 w-3 text-[#34D399]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-[12.5px] text-[#F5F3EF] leading-snug">
                        {q.question}
                      </p>

                      {q.rationale && (
                        <p className="text-[11px] text-[#9E99A8] leading-snug">
                          {q.rationale}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Brief & Checklist */}
        {activeTab === 'brief' && (
          <div className="p-4 space-y-6">
            <EditableBriefPanel
              project={project}
              onSaveBrief={onSaveBrief}
              saving={savingBrief}
            />

            {/* Deliverables Checklist */}
            <section className="pt-5 border-t border-[#24212C] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-[#E07A5F]" />
                  <h3 className="text-xs font-semibold text-[#F5F3EF]">
                    Deliverables Checklist
                  </h3>
                </div>
                <span className="font-mono tabular-nums text-[11px] text-[#9E99A8]">
                  {completedCount} of {deliverables.length} Verified ({progressPct}%)
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full rounded-full bg-[#0C0B0E] overflow-hidden">
                <div
                  style={{ width: `${progressPct}%` }}
                  className="h-full bg-[#E07A5F] transition-all duration-300"
                />
              </div>

              <div className="rounded-md border border-[#24212C] bg-[#0C0B0E] divide-y divide-[#24212C]">
                {deliverables.map((del) => {
                  const hint = STATUS_META[del.status_hint] || STATUS_META.unclear
                  return (
                    <label
                      key={del.id}
                      className="flex items-start gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-[#1A1821]/70 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={del.completed}
                        onChange={(e) => onToggleDeliverable(del.id, e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-[#363142] bg-[#131217] cursor-pointer accent-[#E07A5F]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-xs font-medium ${
                              del.completed
                                ? 'line-through text-[#6B6678]'
                                : 'text-[#F5F3EF]'
                            }`}
                          >
                            {del.title}
                          </span>
                          <span className="rounded border border-[#24212C] bg-[#131217] px-1.5 py-0.5 text-[9.5px] text-[#9E99A8]">
                            {del.category}
                          </span>
                          <span className={`h-1.5 w-1.5 rounded-full ${hint.dot}`} />
                        </div>
                        <p className="text-[11px] text-[#9E99A8] mt-0.5 leading-snug">
                          {del.description}
                        </p>
                      </div>
                    </label>
                  )
                })}
              </div>

              {/* Add Custom Deliverable + Markdown Export */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <form onSubmit={handleAddDeliverable} className="flex gap-1.5 flex-1 min-w-[220px]">
                  <input
                    type="text"
                    value={newDelTitle}
                    onChange={(e) => setNewDelTitle(e.target.value)}
                    placeholder="Add custom deliverable…"
                    className="br-input py-1.5 text-xs flex-1"
                  />
                  <button
                    type="submit"
                    disabled={addingDel || !newDelTitle.trim()}
                    className="br-btn-secondary py-1.5 px-2.5 text-xs shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#E07A5F]" />
                    Add
                  </button>
                </form>

                <button
                  type="button"
                  disabled={!!exportingFormat}
                  onClick={() => onExport('markdown')}
                  className="br-btn-secondary py-1.5 px-3 text-xs shrink-0"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-[#A78BFA]" />
                  {exportingFormat === 'markdown' ? 'Exporting…' : 'Export Markdown'}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Sticky Bottom Action Bar */}
      <footer className="shrink-0 px-4 py-2.5 border-t border-[#24212C] bg-[#0C0B0E] flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-[#9E99A8] flex items-center gap-2">
          <span className="font-mono tabular-nums text-[#F5F3EF] font-semibold">
            {c.score_pct}%
          </span>
          <span>Readiness</span>
          <span className="text-[#4B4659]">·</span>
          <span className="hidden sm:inline">
            {c.confirmed_count} confirmed, {c.unclear_count} unclear, {c.missing_count} missing
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange('questions')}
            className="br-btn-secondary py-1.5 px-3 text-[11.5px]"
          >
            Review Questions ({questions.length})
          </button>

          {activeTab !== 'brief' ? (
            <button
              type="button"
              onClick={() => onTabChange('brief')}
              className="br-btn-primary py-1.5 px-3 text-[11.5px]"
            >
              Generate Client Brief
            </button>
          ) : (
            <button
              type="button"
              disabled={!!exportingFormat}
              onClick={() => onExport('pdf')}
              className="br-btn-primary py-1.5 px-3 text-[11.5px]"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
          )}
        </div>
      </footer>
    </section>
  )
}
