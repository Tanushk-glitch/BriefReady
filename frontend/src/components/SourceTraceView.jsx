import { useMemo } from 'react'
import { Edit3, FileText, Info } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { buildHighlightSegments } from '../lib/utils'

export default function SourceTraceView({
  rawRequest,
  requirements,
  vagueTerms,
  activeReqId,
  onSelectReq,
  onOpenReanalyze,
}) {
  const segments = useMemo(
    () => buildHighlightSegments(rawRequest, requirements, vagueTerms),
    [rawRequest, requirements, vagueTerms]
  )

  return (
    <section className="br-panel p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-sky-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Input &amp; Source Trace
          </h2>
          <span className="rounded bg-slate-800 border border-[#1E293B] px-1.5 py-0.5 text-[10px] text-slate-400">
            Read-only verbatim
          </span>
        </div>

        <button type="button" onClick={onOpenReanalyze} className="br-btn-secondary py-1.5 text-[11px]">
          <Edit3 className="h-3.5 w-3.5 text-sky-400" />
          Edit &amp; Re-Analyze
        </button>
      </div>

      {/* Color-coded legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Confirmed Span
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Unclear / Vague Term
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" /> Missing (listed below)
        </span>
        <span className="ml-auto hidden sm:inline-flex items-center gap-1 text-[10.5px] text-slate-500">
          <Info className="h-3 w-3" /> Click a highlight to jump to its card
        </span>
      </div>

      <div className="rounded-lg bg-[#0B1220] border border-[#1E293B] p-3.5 text-[13px] leading-7 text-slate-200 whitespace-pre-wrap font-normal">
        {segments.map((seg, idx) => {
          if (!seg.highlighted) {
            return <span key={idx}>{seg.text}</span>
          }
          const meta = STATUS_META[seg.status] || STATUS_META.unclear
          const isSelected = seg.reqId && seg.reqId === activeReqId
          return (
            <span
              key={idx}
              title={seg.label}
              onClick={() => {
                if (seg.reqId) onSelectReq(seg.reqId)
              }}
              className={`rounded-sm px-0.5 transition-all cursor-pointer ${
                isSelected ? meta.highlightActive : meta.highlight
              }`}
            >
              {seg.text}
            </span>
          )
        })}
      </div>

      {vagueTerms && vagueTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[10.5px] font-medium text-amber-300/90 mr-1">
            Vague terms flagged:
          </span>
          {vagueTerms.map((vt) => (
            <span
              key={vt.id}
              title={`${vt.reason} — ${vt.impact_note}`}
              className="rounded-full bg-amber-500/10 border border-amber-500/35 px-2 py-0.5 text-[10.5px] font-mono text-amber-300"
            >
              &ldquo;{vt.term}&rdquo;
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
