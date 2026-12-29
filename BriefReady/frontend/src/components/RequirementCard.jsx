import { useState } from 'react'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { getEffectiveStatus } from '../lib/utils'

export default function RequirementCard({
  requirement,
  isHighlighted,
  onSelect,
  onOverride,
  savingOverride,
}) {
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

  const whyText =
    requirement.uncertainty_reason ||
    requirement.override_note ||
    requirement.impact_note

  return (
    <div
      id={`req-card-${requirement.id}`}
      onClick={() => onSelect(requirement.id)}
      className={`px-4 py-3.5 transition-colors cursor-pointer ${
        isHighlighted
          ? 'bg-[#1A1821] br-row-pulse'
          : 'hover:bg-[#1A1821]/70'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Status dot + pill + category + provenance */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${effMeta.badge}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${effMeta.dot}`} />
              {effMeta.label}
            </span>

            <span className="rounded border border-[#24212C] bg-[#0C0B0E] px-1.5 py-0.5 text-[10px] text-[#9E99A8] capitalize">
              {requirement.category.replace('_', ' ')}
            </span>

            {isOverridden && (
              <span
                title="Original AI classification is always preserved"
                className="rounded border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-1.5 py-0.5 text-[10px] text-[#A78BFA]"
              >
                Override · AI was {aiMeta.short}
              </span>
            )}
          </div>

          {/* Requirement Title */}
          <h3 className="text-[13px] font-medium text-[#F5F3EF] leading-snug">
            {requirement.title}
          </h3>

          {/* Verbatim quoted evidence chip */}
          {requirement.source_quote ? (
            <div className="inline-block max-w-full rounded border border-[#24212C] bg-[#0C0B0E] px-2 py-1 font-mono text-[10.5px] text-[#9E99A8] leading-relaxed">
              &ldquo;{requirement.source_quote}&rdquo;
            </div>
          ) : (
            <div className="inline-block rounded border border-[#F43F5E]/25 bg-[#F43F5E]/5 px-2 py-0.5 font-mono text-[10.5px] text-[#F43F5E]">
              Not specified in client request
            </div>
          )}

          {/* One-line Why reason */}
          {whyText && (
            <p className="text-[11.5px] text-[#9E99A8] leading-snug">
              <span className="text-[#6B6678]">Why: </span>
              {whyText}
            </p>
          )}
        </div>

        {/* Clean Clarify / Override action */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setPendingStatus(requirement.manual_override || requirement.ai_status)
            setOverrideNote(requirement.override_note || '')
            setOverrideOpen((prev) => !prev)
          }}
          className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            overrideOpen || isOverridden
              ? 'border-[#A78BFA]/45 bg-[#A78BFA]/10 text-[#A78BFA]'
              : 'border-[#24212C] bg-[#0C0B0E] text-[#9E99A8] hover:text-[#F5F3EF] hover:border-[#363142]'
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
          {effective === 'confirmed' ? 'Override' : 'Clarify'}
        </button>
      </div>

      {/* Inline Manual Override Drawer */}
      {overrideOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-3 rounded-md border border-[#24212C] bg-[#0C0B0E] p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-[#F5F3EF]">Manual Status Override</span>
            <span className="text-[#9E99A8]">
              AI status:{' '}
              <strong className={aiMeta.text}>{requirement.ai_status.toUpperCase()}</strong>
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
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? sm.badge
                      : 'bg-[#131217] text-[#9E99A8] border-[#24212C] hover:text-[#F5F3EF]'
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
            placeholder="Reviewer note (e.g., Confirmed on discovery call)…"
            className="br-input py-1.5 text-xs"
          />

          <div className="flex items-center justify-between gap-2">
            {isOverridden ? (
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(null)}
                className="inline-flex items-center gap-1 text-[11px] text-[#9E99A8] hover:text-[#F5F3EF]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset to AI
              </button>
            ) : (
              <span className="text-[10.5px] text-[#6B6678]">
                Original AI decision is preserved
              </span>
            )}
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setOverrideOpen(false)}
                className="br-btn-secondary py-1 text-[11px]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(pendingStatus)}
                className="br-btn-primary py-1 text-[11px]"
              >
                Save Override
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
