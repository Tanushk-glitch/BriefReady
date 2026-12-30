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
    <section className="br-card rounded-3xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#EAE4F2] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#302B46]">Original client request</h2>
          <p className="text-xs text-[#777087]">
            Highlighted phrases link directly to extracted findings.
          </p>
        </div>

        {!readOnly && onOpenReanalyze && (
          <button type="button" onClick={onOpenReanalyze} className="br-btn-secondary py-1.5 text-xs">
            <Edit3 className="h-3.5 w-3.5 text-[#6B4CB0]" />
            Edit &amp; re-analyze
          </button>
        )}
      </div>

      <div className="px-5 py-2 border-b border-[#EAE4F2] bg-[#FAF8FC] flex flex-wrap items-center gap-4 text-xs font-medium text-[#5A536C]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#348A67]" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D97A52]" /> Needs clarification / vague
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C95C84]" /> Missing info
        </span>
      </div>

      <div className="p-4 sm:p-5 overflow-x-auto max-h-[420px] overflow-y-auto">
        <div className="text-sm leading-7 text-[#302B46]">
          {lines.map((lineSegs, lineIdx) => (
            <div key={lineIdx} className="flex items-start gap-3">
              <span className="w-6 shrink-0 select-none text-right font-mono text-xs leading-7 text-[#9B93AD]">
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
                      ? 'bg-[#FFF1EA] border-b-2 border-dashed border-[#D97A52] text-[#5F2914] font-medium'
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
        <div className="px-5 py-3 border-t border-[#EAE4F2] bg-[#FFF1EA]/80 space-y-2">
          <div className="text-xs font-bold text-[#7C3A20]">
            Vague language flagged ({vagueTerms.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {vagueTerms.map((vt) => (
              <span
                key={vt.id}
                title={`${vt.reason} — ${vt.suggested_clarification}`}
                className="rounded-full border border-[#F7C5AE] bg-white px-2.5 py-0.5 font-mono text-xs text-[#7C3A20]"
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
