import { AlertOctagon, AlertTriangle, ShieldAlert } from 'lucide-react'

const SEVERITY_META = {
  critical: {
    badge: 'bg-rose-500/15 text-rose-200 border-rose-500/30',
    icon: AlertOctagon,
    iconColor: 'text-rose-400',
  },
  high: {
    badge: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
  },
  medium: {
    badge: 'bg-sky-500/15 text-sky-200 border-sky-500/30',
    icon: ShieldAlert,
    iconColor: 'text-sky-400',
  },
  low: {
    badge: 'bg-white/[0.06] text-[#A7A7A7] border-[#333333]',
    icon: ShieldAlert,
    iconColor: 'text-[#D9C3AB]',
  },
}

export default function RiskAlertCards({ risks }) {
  if (!risks || risks.length === 0) {
    return (
      <section className="br-glass p-5 text-xs sm:text-sm text-[#A7A7A7]">
        No major risks or contradictions were detected in this request.
      </section>
    )
  }

  return (
    <section className="br-glass overflow-hidden">
      <div className="px-4 py-3 border-b border-[#333333] flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#F9F9F9]">Risks &amp; contradictions</h2>
        <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-rose-200">
          {risks.length} flagged
        </span>
      </div>

      <div className="divide-y divide-[#333333]">
        {risks.map((risk) => {
          const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium
          const Icon = meta.icon
          return (
            <div key={risk.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${meta.iconColor}`} />
                  <h3 className="text-xs sm:text-sm font-bold text-[#F9F9F9]">{risk.title}</h3>
                </div>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                  {risk.kind === 'contradiction' ? 'Conflict' : risk.severity}
                </span>
              </div>
              <p className="pl-6 text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">
                {risk.description}
              </p>
              {risk.evidence_quotes && risk.evidence_quotes.length > 0 && (
                <div className="pl-6 flex flex-wrap gap-1.5">
                  {risk.evidence_quotes.map((ev, i) => (
                    <span
                      key={i}
                      className="rounded-md border border-[#333333] bg-black/50 px-2 py-0.5 font-mono text-[11px] text-[#D9C3AB]"
                    >
                      &ldquo;{ev}&rdquo;
                    </span>
                  ))}
                </div>
              )}
              <p className="pl-6 text-[11px] text-[#646464]">{risk.impact_note}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
