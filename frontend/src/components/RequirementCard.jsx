import { useState } from 'react'
import { AlertCircle, CheckCircle2, HelpCircle, Quote, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { getEffectiveStatus } from '../lib/utils'

const STATUS_ICONS = {
  confirmed: CheckCircle2,
  unclear: HelpCircle,
  missing: AlertCircle,
}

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
  const Icon = STATUS_ICONS[effective] || HelpCircle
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
      className={`br-card p-3.5 space-y-2.5 transition-all cursor-pointer ${
        isHighlighted
          ? 'ring-1 ring-sky-400/70 border-sky-500/60 bg-[#131f35]'
          : 'hover:border-slate-700'
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${effMeta.badge}`}
            >
              <Icon className="h-3 w-3" />
              {effMeta.label}
            </span>

            {isOverridden && (
              <span
                title="Original AI classification is always preserved"
                className="inline-flex items-center gap-1 rounded-full bg-slate-800 border border-slate-600/60 px-2 py-0.5 text-[10px] text-slate-300"
              >
                Override · AI was{' '}
                <span className={`font-semibold uppercase ${aiMeta.text}`}>
                  {requirement.ai_status}
                </span>
              </span>
            )}

            <span className="rounded bg-[#0B1220] border border-[#1E293B] px-1.5 py-0.5 text-[10px] text-slate-400 capitalize">
              {requirement.category.replace('_', ' ')}
            </span>

            {typeof requirement.bert_confidence === 'number' && (
              <span className="font-mono text-[9.5px] text-slate-500">
                BERT {Math.round(requirement.bert_confidence * 100)}%
              </span>
            )}
          </div>

          <h3 className="text-[13px] font-semibold text-slate-100 leading-snug">
            {requirement.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setPendingStatus(requirement.manual_override || requirement.ai_status)
            setOverrideNote(requirement.override_note || '')
            setOverrideOpen((prev) => !prev)
          }}
          className={`shrink-0 inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10.5px] font-medium transition-colors ${
            overrideOpen || isOverridden
              ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
              : 'bg-[#0B1220] text-slate-400 border-[#1E293B] hover:text-slate-200 hover:border-slate-600'
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
          Override
        </button>
      </div>

      {/* Exact verbatim source quote */}
      <div
        className={`rounded-md bg-[#0B1220] border-l-2 px-3 py-2 text-[11.5px] ${
          requirement.source_quote ? effMeta.border : 'border-rose-500/50'
        }`}
      >
        <div className="flex items-start gap-2">
          <Quote className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500" />
          {requirement.source_quote ? (
            <p className="text-slate-200 italic leading-relaxed">
              &ldquo;{requirement.source_quote}&rdquo;
            </p>
          ) : (
            <p className="text-rose-300/90 italic">
              Not specified in the original client request.
            </p>
          )}
        </div>
      </div>

      {/* Uncertainty reason */}
      {requirement.uncertainty_reason && (
        <div className="text-[11.5px] text-amber-200/90 bg-amber-500/5 border border-amber-500/20 rounded-md px-2.5 py-1.5">
          <span className="font-semibold text-amber-300">Uncertainty reason: </span>
          {requirement.uncertainty_reason}
        </div>
      )}

      {/* Override note if present */}
      {requirement.override_note && (
        <div className="text-[11px] text-sky-200/90 bg-sky-500/5 border border-sky-500/20 rounded-md px-2.5 py-1.5">
          <span className="font-semibold text-sky-300">Reviewer note: </span>
          {requirement.override_note}
        </div>
      )}

      {/* Cautious impact note */}
      <p className="text-[11px] text-slate-400 leading-relaxed">
        <span className="font-medium text-slate-300">Impact note: </span>
        {requirement.impact_note}
      </p>

      {/* Manual Override drawer (preserves ai_status) */}
      {overrideOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="rounded-lg bg-[#0B1220] border border-sky-500/35 p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-200">
              Manual Classification Override
            </span>
            <span className="text-slate-400">
              Original <code className="text-slate-300">ai_status</code>:{' '}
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
                      : 'bg-[#111827] text-slate-400 border-[#1E293B] hover:text-slate-200'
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
            placeholder="Optional note (e.g., Confirmed on discovery call)…"
            className="br-input py-1.5 text-xs"
          />

          <div className="flex items-center justify-between gap-2">
            {isOverridden ? (
              <button
                type="button"
                disabled={savingOverride}
                onClick={() => applyOverride(null)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
                Reset to AI status
              </button>
            ) : (
              <span className="text-[10.5px] text-slate-500">
                Preserves AI decision for auditability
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
    </article>
  )
}
