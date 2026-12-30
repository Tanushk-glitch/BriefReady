import { useState } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { getEffectiveStatus } from '../lib/utils'

export default function RequirementCard({
  requirement,
  isHighlighted,
  onSelect,
  onOverride,
  savingOverride,
  readOnly = false,
}) {
  const [expanded, setExpanded] = useState(isHighlighted)
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [overrideNote, setOverrideNote] = useState(requirement.override_note || '')
  const [pendingStatus, setPendingStatus] = useState(
    requirement.manual_override || requirement.ai_status
  )

  const effective = getEffectiveStatus(requirement)
  const effMeta = STATUS_META[effective] || STATUS_META.unclear
  const aiMeta = STATUS_META[requirement.ai_status] || STATUS_META.unclear
  const isOverridden = requirement.manual_override != null

  const applyOverride = async (newStatus) => {
    await onOverride(requirement.id, {
      manual_override: newStatus,
      override_note: newStatus ? overrideNote.trim() || null : null,
    })
    setOverrideOpen(false)
  }

  return (
    <article
      id={`req-card-${requirement.id}`}
      onClick={() => onSelect(requirement.id)}
      className={`br-card rounded-3xl p-4 sm:p-5 border-l-4 ${effMeta.cardAccent} transition-all ${
        isHighlighted ? 'ring-2 ring-[#F4BBD0] br-flash' : 'hover:border-[#DCCCF5]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${effMeta.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${effMeta.dot}`} />
              {effMeta.label}
            </span>
            <span className="rounded-full border border-[#C4D8F6] bg-[#EFF5FD] px-2.5 py-0.5 text-xs font-medium text-[#254A7C] capitalize">
              {requirement.category.replace('_', ' ')}
            </span>
            {isOverridden && (
              <span className="rounded-full border border-[#DCCCF5] bg-[#F4EFFC] px-2.5 py-0.5 text-xs font-semibold text-[#4A317A]">
                Updated manually · Original: {aiMeta.short}
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-[15px] font-bold text-[#302B46] leading-snug">
            {requirement.title}
          </h3>

          {requirement.source_quote ? (
            <blockquote className="rounded-2xl border border-[#EAE4F2] bg-[#FAF8FC] px-3.5 py-2 font-mono text-xs text-[#302B46] leading-relaxed">
              &ldquo;{requirement.source_quote}&rdquo;
            </blockquote>
          ) : (
            <div className="inline-block rounded-full border border-[#F0B4CA] bg-[#FDF0F5] px-3 py-1 text-xs font-semibold text-[#7D2949]">
              Not mentioned in the client request — mark To be confirmed
            </div>
          )}

          {requirement.uncertainty_reason && (
            <p className="text-sm text-[#5A536C] leading-relaxed">
              <span className="font-semibold text-[#302B46]">Why it matters: </span>
              {requirement.uncertainty_reason}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
          {!readOnly && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setPendingStatus(requirement.manual_override || requirement.ai_status)
                setOverrideNote(requirement.override_note || '')
                setOverrideOpen((prev) => !prev)
              }}
              className="br-btn-secondary py-1.5 px-3 text-xs"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#6B4CB0]" />
              Update
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded((prev) => !prev)
            }}
            aria-label={expanded ? 'Hide details' : 'Show details'}
            className="p-1.5 rounded-full text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46] transition-colors"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[#EAE4F2] space-y-2 text-xs sm:text-sm text-[#5A536C]">
          <p>
            <span className="font-semibold text-[#302B46]">What to do next: </span>
            {requirement.impact_note}
          </p>
          {requirement.override_note && (
            <p className="text-[#4A317A]">
              <span className="font-semibold">Reviewer note: </span>
              {requirement.override_note}
            </p>
          )}
          {requirement.vague_terms && requirement.vague_terms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-semibold text-[#7C3A20]">Ambiguous terms:</span>
              {requirement.vague_terms.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[#F7C5AE] bg-[#FFF1EA] px-2 py-0.5 font-mono text-xs text-[#7C3A20]"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {overrideOpen && !readOnly && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 rounded-2xl border border-[#DCCCF5] bg-[#F4EFFC]/65 p-4 space-y-3"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#302B46]">Update status manually</span>
            <span className="text-[#777087]">
              Original analysis: <strong className={aiMeta.text}>{aiMeta.short}</strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {['confirmed', 'unclear', 'missing'].map((st) => {
              const sm = STATUS_META[st]
              const active = pendingStatus === st
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPendingStatus(st)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? sm.badge
                      : 'border-[#DDD5E9] bg-white text-[#5A536C] hover:bg-[#FDF0F5]'
                  }`}
                >
                  {sm.label}
                </button>
              )
            })}
          </div>

          <input
            type="text"
            value={overrideNote}
            onChange={(e) => setOverrideNote(e.target.value)}
            placeholder="Reason for change (e.g., Confirmed by client on call)"
            className="br-input text-xs py-2"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {isOverridden ? (
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777087] hover:text-[#302B46]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to original
              </button>
            ) : (
              <span className="text-xs text-[#777087]">
                Original status is always preserved for transparency.
              </span>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOverrideOpen(false)}
                className="br-btn-secondary py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(pendingStatus)}
                className="br-btn-primary py-1.5 text-xs"
              >
                Save update
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  )
}
