import { useMemo } from 'react'
import { Edit3 } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { buildHighlightSegments } from '../lib/utils'

function splitSegmentsByLine(segments) {
  const lines = [[]]
  for (const seg of segments) {
    const parts = seg.text.split('\n')
    parts.forEach((part, idx) => {
      if (idx > 0) lines.push([])
      if (part.length > 0) {
        lines[lines.length - 1].push({ ...seg, text: part })
      }
    })
  }
  return lines
}

export default function SourceTraceView({
  rawRequest,
  requirements,
  vagueTerms,
  activeReqId,
  onSelectReq,
  onOpenReanalyze,
  readOnly = false,
}) {
  const lines = useMemo(() => {
    const segs = buildHighlightSegments(rawRequest, requirements, vagueTerms)
    return splitSegmentsByLine(segs)
  }, [rawRequest, requirements, vagueTerms])

  return (
    <section className="br-glass overflow-hidden">
      <div className="px-4 py-3 border-b border-[#333333] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#F9F9F9]">Original client request</h2>
          <p className="text-xs text-[#646464]">
            Highlighted phrases link directly to extracted findings.
          </p>
        </div>

        {!readOnly && onOpenReanalyze && (
          <button type="button" onClick={onOpenReanalyze} className="br-btn-secondary py-1.5 text-xs">
            <Edit3 className="h-3.5 w-3.5 text-[#E85002]" />
            Edit &amp; re-analyze
          </button>
        )}
      </div>

      <div className="px-4 py-2 border-b border-[#333333] bg-white/[0.02] flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#A7A7A7]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Needs clarification / vague
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-400" /> Missing info
        </span>
      </div>

      <div className="p-4 overflow-x-auto max-h-[420px] overflow-y-auto bg-black/40">
        <div className="text-xs sm:text-sm leading-7 text-[#F9F9F9]">
          {lines.map((lineSegs, lineIdx) => (
            <div key={lineIdx} className="flex items-start gap-3">
              <span className="w-6 shrink-0 select-none text-right font-mono text-[11px] leading-7 text-[#646464]">
                {lineIdx + 1}
              </span>
              <div className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                {lineSegs.length === 0 ? (
                  <span>&nbsp;</span>
                ) : (
                  lineSegs.map((seg, segIdx) => {
                    if (!seg.highlighted) {
                      return <span key={segIdx}>{seg.text}</span>
                    }
                    const meta = STATUS_META[seg.status] || STATUS_META.unclear
                    const isSelected = seg.reqId && seg.reqId === activeReqId
                    const isNestedVague = Boolean(seg.vagueTerm)
                    const styleClass = isNestedVague
                      ? 'bg-amber-500/15 border-b border-dashed border-amber-400 text-amber-200 font-medium'
                      : isSelected
                        ? meta.highlightActive
                        : meta.highlight
                    return (
                      <span
                        key={segIdx}
                        title={seg.label}
                        onClick={() => {
                          if (seg.reqId) onSelectReq(seg.reqId)
                        }}
                        className={`rounded px-0.5 transition-colors ${
                          seg.reqId ? 'cursor-pointer' : 'cursor-help'
                        } ${styleClass}`}
                      >
                        {seg.text}
                      </span>
                    )
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {vagueTerms && vagueTerms.length > 0 && (
        <div className="px-4 py-3 border-t border-[#333333] bg-amber-500/[0.06] space-y-2">
          <div className="text-xs font-semibold text-amber-200">
            Vague language flagged ({vagueTerms.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {vagueTerms.map((vt) => (
              <span
                key={vt.id}
                title={`${vt.reason} — ${vt.suggested_clarification}`}
                className="rounded-md border border-amber-500/30 bg-black/50 px-2 py-0.5 font-mono text-[11px] text-amber-200"
              >
                &ldquo;{vt.term}&rdquo;
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
