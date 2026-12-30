import { History } from 'lucide-react'
import { formatDateTime } from '../lib/utils'

export default function HistoryPanel({ versions = [], currentVersion }) {
  return (
    <div className="space-y-4">
      <div className="br-card rounded-3xl p-5 space-y-1">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#6B4CB0]" />
          <h2 className="text-base font-bold text-[#302B46]">Project version history</h2>
        </div>
        <p className="text-sm text-[#777087]">
          Currently viewing <span className="font-mono font-semibold text-[#4A317A]">v{currentVersion}</span>. Every saved brief edit, manual override, and re-analysis is recorded here.
        </p>
      </div>

      {versions.length === 0 ? (
        <div className="br-card rounded-3xl p-8 text-center text-sm text-[#777087]">
          No version snapshots recorded yet.
        </div>
      ) : (
        <div className="br-card rounded-3xl divide-y divide-[#EAE4F2]">
          {versions.map((ver) => (
            <div key={ver.version} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F4EFFC] border border-[#DCCCF5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4A317A]">
                    v{ver.version}
                  </span>
                  <span className="text-sm font-bold text-[#302B46]">
                    {ver.change_summary}
                  </span>
                </div>
                <p className="text-xs text-[#777087]">
                  Saved by {ver.saved_by} · {formatDateTime(ver.saved_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold tabular-nums shrink-0">
                <span className="text-[#1E5640]">{ver.confirmed_count} confirmed</span>
                <span className="text-[#7C3A20]">{ver.unclear_count} unclear</span>
                <span className="text-[#7D2949]">{ver.missing_count} missing</span>
                <span className="rounded-full bg-[#EFF5FD] border border-[#C4D8F6] px-2.5 py-0.5 text-[#254A7C]">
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
