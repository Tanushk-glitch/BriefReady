import { ShieldCheck } from 'lucide-react'

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#131217] border border-[#E07A5F]/40">
        <ShieldCheck className="h-4 w-4 text-[#E07A5F]" strokeWidth={2} />
        <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#A78BFA] ring-2 ring-[#0C0B0E]" />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="text-[13px] font-semibold tracking-tight text-[#F5F3EF]">
            BriefReady
          </div>
          <p className="text-[10px] text-[#9E99A8] truncate">Clarity Before Commitment.</p>
        </div>
      )}
    </div>
  )
}
