import { ShieldCheck } from 'lucide-react'

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500/25 via-emerald-500/15 to-slate-900 border border-sky-400/40 shadow-inner">
        <ShieldCheck className="h-4.5 w-4.5 text-sky-300" strokeWidth={2.2} />
        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0F172A]" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="text-sm font-bold tracking-tight text-slate-50 flex items-center gap-1.5">
            BriefReady
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-sky-300 border border-sky-500/25">
              MVP
            </span>
          </div>
          <p className="text-[10.5px] text-slate-400 truncate">Clarity Before Commitment.</p>
        </div>
      )}
    </div>
  )
}
