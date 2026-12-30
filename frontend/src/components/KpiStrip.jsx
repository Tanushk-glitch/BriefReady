export default function KpiStrip({ completeness }) {
  if (!completeness) return null

  const {
    score_pct,
    confirmed_count,
    unclear_count,
    missing_count,
    total_count,
    disclaimer,
  } = completeness

  const total = Math.max(total_count || 1, 1)

  return (
    <section
      aria-label="Scope readiness metrics"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3"
    >
      {/* Card 1: Readiness Score with segmented scope breakdown bar */}
      <div
        title={disclaimer}
        className="rounded-lg border border-[#24212C] bg-[#131217] px-4 py-3 flex flex-col justify-between gap-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#9E99A8]">Readiness Score</span>
          <span className="font-mono tabular-nums text-sm font-semibold text-[#F5F3EF]">
            {score_pct}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#0C0B0E] overflow-hidden flex">
          <div
            style={{ width: `${(confirmed_count / total) * 100}%` }}
            className="h-full bg-[#34D399] transition-all duration-300"
          />
          <div
            style={{ width: `${(unclear_count / total) * 100}%` }}
            className="h-full bg-[#F59E0B] transition-all duration-300"
          />
          <div
            style={{ width: `${(missing_count / total) * 100}%` }}
            className="h-full bg-[#F43F5E]/80 transition-all duration-300"
          />
        </div>
      </div>

      {/* Card 2: Confirmed */}
      <div className="rounded-lg border border-[#24212C] bg-[#131217] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#34D399]" />
          <span className="text-[11px] font-medium text-[#9E99A8]">Confirmed</span>
        </div>
        <span className="font-mono tabular-nums text-lg font-semibold text-[#F5F3EF]">
          {confirmed_count}
        </span>
      </div>

      {/* Card 3: Unclear / Gaps */}
      <div className="rounded-lg border border-[#24212C] bg-[#131217] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
          <span className="text-[11px] font-medium text-[#9E99A8]">Unclear / Gaps</span>
        </div>
        <span className="font-mono tabular-nums text-lg font-semibold text-[#F5F3EF]">
          {unclear_count}
        </span>
      </div>

      {/* Card 4: Missing / Essential */}
      <div className="rounded-lg border border-[#24212C] bg-[#131217] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
          <span className="text-[11px] font-medium text-[#9E99A8]">Missing / Essential</span>
        </div>
        <span className="font-mono tabular-nums text-lg font-semibold text-[#F5F3EF]">
          {missing_count}
        </span>
      </div>
    </section>
  )
}
