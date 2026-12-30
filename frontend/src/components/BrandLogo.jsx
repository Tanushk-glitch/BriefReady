import { FileCheck2 } from 'lucide-react'

export default function BrandLogo({ compact = false, showTagline = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F4BBD0] via-[#DCCCF5] to-[#D8E5FA] text-[#302B46] shadow-sm border border-white">
        <FileCheck2 className="h-[19px] w-[19px]" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="text-[15px] font-bold tracking-tight text-[#302B46]">
            BriefReady
          </div>
          {showTagline && (
            <p className="text-[11px] font-medium text-[#777087]">
              Clarity before commitment
            </p>
          )}
        </div>
      )}
    </div>
  )
}
