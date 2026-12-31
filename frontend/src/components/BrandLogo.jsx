import { FileCheck2 } from 'lucide-react'

export default function BrandLogo({ compact = false, showTagline = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6D261F] via-[#F15A3A] to-[#FF9B77] text-[#FFFFFF] border border-[#FFE2D2]/25">
        <FileCheck2 className="h-[17px] w-[17px]" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="text-[14px] font-bold tracking-tight text-[#FFE2D2]">
            BriefReady
          </div>
          {showTagline && (
            <p className="text-[10.5px] font-medium text-[#FFE2D2]/55">
              Clarity before commitment
            </p>
          )}
        </div>
      )}
    </div>
  )
}
