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
      className={`br-glass p-4 border-l-4 ${effMeta.cardAccent} transition-all ${
        isHighlighted ? 'ring-1 ring-[#E85002] br-flash' : 'hover:border-white/20'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${effMeta.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${effMeta.dot}`} />
              {effMeta.label}
            </span>
            <span className="rounded-full border border-[#333333] bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-[#A7A7A7] capitalize">
              {requirement.category.replace('_', ' ')}
            </span>
            {isOverridden && (
              <span className="rounded-full border border-[#E85002]/40 bg-[#E85002]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#D9C3AB]">
                Manual override · AI: {aiMeta.short}
              </span>
            )}
          </div>

          <h3 className="text-sm font-bold text-[#F9F9F9] leading-snug">
            {requirement.title}
          </h3>

          {requirement.source_quote ? (
            <blockquote className="rounded-xl border border-[#333333] bg-black/50 px-3 py-2 font-mono text-xs text-[#D9C3AB] leading-relaxed">
              &ldquo;{requirement.source_quote}&rdquo;
            </blockquote>
          ) : (
            <div className="inline-block rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
              Not mentioned in the client request — mark To be confirmed
            </div>
          )}

          {requirement.uncertainty_reason && (
            <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">
              <span className="font-semibold text-[#F9F9F9]">Why it matters: </span>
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
              className="br-btn-secondary py-1 px-2.5 text-xs"
            >
              <SlidersHorizontal className="h-3 w-3 text-[#E85002]" />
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
            className="p-1.5 rounded-lg text-[#646464] hover:bg-white/[0.06] hover:text-[#F9F9F9] transition-colors"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-[#333333] space-y-2 text-xs text-[#A7A7A7]">
          <p>
            <span className="font-semibold text-[#F9F9F9]">What to do next: </span>
            {requirement.impact_note}
          </p>
          {requirement.override_note && (
            <p className="text-[#D9C3AB]">
              <span className="font-semibold">Reviewer note: </span>
              {requirement.override_note}
            </p>
          )}
          {requirement.vague_terms && requirement.vague_terms.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-semibold text-amber-200">Ambiguous terms:</span>
              {requirement.vague_terms.map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-200"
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
          className="mt-3.5 rounded-xl border border-[#E85002]/30 bg-black/60 p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#F9F9F9]">Update status manually</span>
            <span className="text-[#646464] font-mono text-[11px]">
              Original AI: <strong className={aiMeta.text}>{aiMeta.short}</strong>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['confirmed', 'unclear', 'missing'].map((st) => {
              const sm = STATUS_META[st]
              const active = pendingStatus === st
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPendingStatus(st)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? sm.badge
                      : 'border-[#333333] bg-white/[0.04] text-[#A7A7A7] hover:bg-white/[0.08]'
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A7A7A7] hover:text-[#F9F9F9]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to original
              </button>
            ) : (
              <span className="text-[11px] text-[#646464]">
                Original status is always preserved for transparency.
              </span>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOverrideOpen(false)}
                className="br-btn-secondary py-1 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(pendingStatus)}
                className="br-btn-primary py-1 text-xs"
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
