import { History } from 'lucide-react'
import { formatDateTime } from '../lib/utils'

export default function HistoryPanel({ versions = [], currentVersion }) {
  return (
    <div className="space-y-4">
      <div className="br-glass p-4 space-y-1">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#E85002]" />
          <h2 className="text-sm font-bold text-[#F9F9F9]">Project version history</h2>
        </div>
        <p className="text-xs text-[#A7A7A7]">
          Currently viewing <span className="font-mono font-semibold text-[#D9C3AB]">v{currentVersion}</span>. Every saved brief edit, manual override, and re-analysis is recorded here.
        </p>
      </div>

      {versions.length === 0 ? (
        <div className="br-glass p-6 text-center text-xs sm:text-sm text-[#A7A7A7]">
          No version snapshots recorded yet.
        </div>
      ) : (
        <div className="br-glass divide-y divide-[#333333]">
          {versions.map((ver) => (
            <div key={ver.version} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-white/[0.06] border border-[#333333] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D9C3AB]">
                    v{ver.version}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#F9F9F9]">
                    {ver.change_summary}
                  </span>
                </div>
                <p className="text-[11px] text-[#646464]">
                  Saved by {ver.saved_by} · {formatDateTime(ver.saved_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] tabular-nums shrink-0">
                <span className="text-emerald-300">{ver.confirmed_count} confirmed</span>
                <span className="text-amber-300">{ver.unclear_count} unclear</span>
                <span className="text-rose-300">{ver.missing_count} missing</span>
                <span className="rounded-md bg-white/[0.06] border border-[#333333] px-2 py-0.5 text-[#F9F9F9]">
                  {ver.completeness_pct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
