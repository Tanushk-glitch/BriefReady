import { AlertOctagon, AlertTriangle, GitCompareArrows, ShieldAlert } from 'lucide-react'

const SEVERITY_STYLE = {
  critical: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-500/10',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
    icon: AlertOctagon,
    iconColor: 'text-rose-400',
  },
  high: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-500/8',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
  },
  medium: {
    border: 'border-sky-500/30',
    bg: 'bg-sky-500/5',
    badge: 'bg-sky-500/15 text-sky-200 border-sky-500/35',
    icon: ShieldAlert,
    iconColor: 'text-sky-400',
  },
  low: {
    border: 'border-slate-700',
    bg: 'bg-[#111827]',
    badge: 'bg-slate-700/60 text-slate-300 border-slate-600/40',
    icon: ShieldAlert,
    iconColor: 'text-slate-400',
  },
}

export default function RiskAlertCards({ risks }) {
  if (!risks || risks.length === 0) {
    return null
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
          <GitCompareArrows className="h-4 w-4 text-rose-400" />
          Risk &amp; Contradiction Engine
        </h2>
        <span className="font-mono text-[11px] text-rose-300">
          {risks.length} alert{risks.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {risks.map((risk) => {
          const style = SEVERITY_STYLE[risk.severity] || SEVERITY_STYLE.medium
          const Icon = style.icon
          const isContradiction = risk.kind === 'contradiction'
          return (
            <div
              key={risk.id}
              className={`rounded-xl border p-3.5 space-y-2 ${style.border} ${style.bg}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${style.iconColor}`} />
                  <h3 className="text-xs font-semibold text-slate-100 leading-snug">
                    {risk.title}
                  </h3>
                </div>
                <span
                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${style.badge}`}
                >
                  {isContradiction ? 'Conflict' : risk.severity}
                </span>
              </div>

              <p className="text-[11.5px] text-slate-300 leading-relaxed">{risk.description}</p>

              {risk.evidence_quotes && risk.evidence_quotes.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {risk.evidence_quotes.map((ev, i) => (
                    <span
                      key={i}
                      className="rounded bg-[#0B1220]/90 border border-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                    >
                      &ldquo;{ev}&rdquo;
                    </span>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-slate-400 italic border-t border-white/5 pt-2">
                Potential impact: {risk.impact_note}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
