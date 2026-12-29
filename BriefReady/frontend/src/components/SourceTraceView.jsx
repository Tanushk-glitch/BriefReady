import { useMemo } from 'react'
import { Edit3 } from 'lucide-react'
import { STATUS_META } from '../lib/constants'
import { buildHighlightSegments } from '../lib/utils'

function splitSegmentsByLine(segments) {
  const lines = [[]]
  for (const seg of segments) {
    const parts = seg.text.split('\n')
    parts.forEach((part, idx) => {
      if (idx > 0) {
        lines.push([])
      }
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
}) {
  const lines = useMemo(() => {
    const segs = buildHighlightSegments(rawRequest, requirements, vagueTerms)
    return splitSegmentsByLine(segs)
  }, [rawRequest, requirements, vagueTerms])

  return (
    <section className="rounded-lg border border-[#24212C] bg-[#131217] overflow-hidden">
      {/* Panel Header */}
      <div className="px-4 py-2.5 border-b border-[#24212C] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-xs font-semibold text-[#F5F3EF] truncate">
            Source Client Request
          </h2>
          <span className="hidden sm:inline text-[10.5px] text-[#6B6678]">
            Click highlight to inspect
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenReanalyze}
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#E07A5F] hover:text-[#EA8C72] transition-colors shrink-0"
        >
          <Edit3 className="h-3 w-3" />
          Edit &amp; Re-Analyze
        </button>
      </div>

      {/* Inline Legend */}
      <div className="px-4 py-1.5 border-b border-[#24212C] bg-[#0C0B0E]/50 flex flex-wrap items-center gap-4 text-[10.5px] text-[#9E99A8]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" /> Vague / Unclear
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F43F5E]" /> Missing / Conflict
        </span>
      </div>

      {/* Line-numbered verbatim text */}
      <div className="p-3 overflow-x-auto max-h-[380px] overflow-y-auto">
        <div className="font-sans text-[12.5px] leading-6 text-[#F5F3EF]">
          {lines.map((lineSegs, lineIdx) => (
            <div key={lineIdx} className="flex items-start gap-3 hover:bg-[#1A1821]/50 rounded px-1">
              <span className="w-6 shrink-0 select-none text-right font-mono text-[10.5px] leading-6 text-[#4B4659]">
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
                    return (
                      <span
                        key={segIdx}
                        title={seg.label}
                        onClick={() => {
                          if (seg.reqId) onSelectReq(seg.reqId)
                        }}
                        className={`rounded-sm px-0.5 transition-colors ${
                          seg.reqId ? 'cursor-pointer' : 'cursor-help'
                        } ${isSelected ? meta.highlightActive : meta.highlight}`}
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

      {/* Compact Vague Terms Strip */}
      {vagueTerms && vagueTerms.length > 0 && (
        <div className="px-4 py-2.5 border-t border-[#24212C] bg-[#0C0B0E]/40 flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-medium text-[#F59E0B] mr-1">
            Vague terms ({vagueTerms.length}):
          </span>
          {vagueTerms.map((vt) => (
            <span
              key={vt.id}
              title={`${vt.reason} — ${vt.impact_note}`}
              className="rounded border border-[#24212C] bg-[#131217] px-1.5 py-0.5 font-mono text-[10px] text-[#F59E0B]"
            >
              &ldquo;{vt.term}&rdquo;
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
