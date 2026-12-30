import { AlertOctagon, AlertTriangle, ShieldAlert } from 'lucide-react'

const SEVERITY_META = {
  critical: {
    badge: 'bg-[#FDF0F5] text-[#7D2949] border-[#F0B4CA]',
    icon: AlertOctagon,
    iconColor: 'text-[#C95C84]',
  },
  high: {
    badge: 'bg-[#FFF1EA] text-[#7C3A20] border-[#F7C5AE]',
    icon: AlertTriangle,
    iconColor: 'text-[#D97A52]',
  },
  medium: {
    badge: 'bg-[#EFF5FD] text-[#254A7C] border-[#C4D8F6]',
    icon: ShieldAlert,
    iconColor: 'text-[#254A7C]',
  },
  low: {
    badge: 'bg-[#F4EFFC] text-[#4A317A] border-[#DCCCF5]',
    icon: ShieldAlert,
    iconColor: 'text-[#6B4CB0]',
  },
}

export default function RiskAlertCards({ risks }) {
  if (!risks || risks.length === 0) {
    return (
      <section className="br-card rounded-3xl p-5 text-sm text-[#777087]">
        No major risks or contradictions were detected in this request.
      </section>
    )
  }

  return (
    <section className="br-card rounded-3xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#EAE4F2] flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#302B46]">Risks &amp; contradictions</h2>
        <span className="rounded-full border border-[#F0B4CA] bg-[#FDF0F5] px-2.5 py-0.5 text-xs font-semibold text-[#7D2949]">
          {risks.length} flagged
        </span>
      </div>

      <div className="divide-y divide-[#EAE4F2]">
        {risks.map((risk) => {
          const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium
          const Icon = meta.icon
          return (
            <div key={risk.id} className="p-4 sm:p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${meta.iconColor}`} />
                  <h3 className="text-sm font-bold text-[#302B46]">{risk.title}</h3>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${meta.badge}`}>
                  {risk.kind === 'contradiction' ? 'Conflict' : risk.severity}
                </span>
              </div>
              <p className="pl-6 text-sm text-[#5A536C] leading-relaxed">{risk.description}</p>
              {risk.evidence_quotes && risk.evidence_quotes.length > 0 && (
                <div className="pl-6 flex flex-wrap gap-1.5">
                  {risk.evidence_quotes.map((ev, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-[#EAE4F2] bg-[#FAF8FC] px-2.5 py-0.5 font-mono text-xs text-[#302B46]"
                    >
                      &ldquo;{ev}&rdquo;
                    </span>
                  ))}
                </div>
              )}
              <p className="pl-6 text-xs text-[#777087]">{risk.impact_note}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
