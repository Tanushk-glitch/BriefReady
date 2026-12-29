import { AlertOctagon, AlertTriangle, ShieldAlert } from 'lucide-react'

const SEVERITY_META = {
  critical: {
    badge: 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/30',
    icon: AlertOctagon,
    iconColor: 'text-[#F43F5E]',
  },
  high: {
    badge: 'bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30',
    icon: AlertTriangle,
    iconColor: 'text-[#F59E0B]',
  },
  medium: {
    badge: 'bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/30',
    icon: ShieldAlert,
    iconColor: 'text-[#A78BFA]',
  },
  low: {
    badge: 'bg-[#1A1821] text-[#9E99A8] border-[#24212C]',
    icon: ShieldAlert,
    iconColor: 'text-[#6B6678]',
  },
}

export default function RiskAlertCards({ risks }) {
  return (
    <section className="rounded-lg border border-[#24212C] bg-[#131217] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#24212C] flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[#F5F3EF]">
          Scope Risks &amp; Contradictions
        </h2>
        <span className="font-mono text-[10.5px] text-[#F43F5E]">
          {risks?.length || 0} flagged
        </span>
      </div>

      {!risks || risks.length === 0 ? (
        <div className="px-4 py-4 text-xs text-[#9E99A8]">
          No scope risks or contradictions detected.
        </div>
      ) : (
        <div className="divide-y divide-[#24212C]">
          {risks.map((risk) => {
            const meta = SEVERITY_META[risk.severity] || SEVERITY_META.medium
            const Icon = meta.icon
            const isContradiction = risk.kind === 'contradiction'
            return (
              <div
                key={risk.id}
                className="px-4 py-3 hover:bg-[#1A1821]/60 transition-colors space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${meta.iconColor}`} />
                    <span className="text-xs font-medium text-[#F5F3EF] leading-snug">
                      {risk.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${meta.badge}`}
                  >
                    {isContradiction ? 'Conflict' : risk.severity}
                  </span>
                </div>

                <p className="pl-5 text-[11.5px] text-[#9E99A8] leading-relaxed">
                  {risk.description}
                </p>

                {risk.evidence_quotes && risk.evidence_quotes.length > 0 && (
                  <div className="pl-5 flex flex-wrap gap-1 pt-0.5">
                    {risk.evidence_quotes.map((ev, i) => (
                      <span
                        key={i}
                        className="rounded border border-[#24212C] bg-[#0C0B0E] px-1.5 py-0.5 font-mono text-[10px] text-[#F5F3EF]"
                      >
                        &ldquo;{ev}&rdquo;
                      </span>
                    ))}
                  </div>
                )}

                <p className="pl-5 text-[11px] text-[#6B6678]">
                  {risk.impact_note}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
