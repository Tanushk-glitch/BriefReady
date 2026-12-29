import { ArrowRight, Check, FileDown, Menu, Share2 } from 'lucide-react'
import { useState } from 'react'

export default function TopCommandBar({
  project,
  activeTab,
  onOpenSidebar,
  onShare,
  onExportPdf,
  exportingFormat,
}) {
  const [shared, setShared] = useState(false)

  const stepActive = !project ? 1 : activeTab === 'brief' ? 3 : 2
  const scorePct = project?.completeness?.score_pct ?? null

  const handleShareClick = async () => {
    if (!onShare) return
    const ok = await onShare()
    if (ok) {
      setShared(true)
      setTimeout(() => setShared(false), 1800)
    }
  }

  return (
    <header className="sticky top-0 z-30 shrink-0 bg-[#0C0B0E] border-b border-[#24212C]">
      {/* Architectural 1px copper-to-amethyst top accent hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#E07A5F] via-[#A78BFA] to-transparent opacity-80" />

      <div className="h-[50px] px-4 flex items-center justify-between gap-4">
        {/* Left: Mobile drawer trigger + Breadcrumb */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="lg:hidden p-1.5 rounded-md border border-[#24212C] bg-[#131217] text-[#9E99A8] hover:text-[#F5F3EF]"
            aria-label="Open projects sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-[#9E99A8] min-w-0"
          >
            <span className="hidden sm:inline">Workspace</span>
            <span className="hidden sm:inline text-[#4B4659]">/</span>
            <span className="hidden md:inline">Projects</span>
            <span className="hidden md:inline text-[#4B4659]">/</span>
            <span className="font-medium text-[#F5F3EF] truncate max-w-[180px] sm:max-w-[280px]">
              {project ? project.title : 'New Brief'}
            </span>
          </nav>
        </div>

        {/* Center: Compact 3-step horizontal flow pill */}
        <div className="hidden xl:flex items-center gap-2 rounded-full border border-[#24212C] bg-[#131217] px-3.5 py-1 text-[11px]">
          <span className={stepActive >= 1 ? 'text-[#E07A5F] font-medium' : 'text-[#9E99A8]'}>
            1. Intake
          </span>
          <ArrowRight className="h-3 w-3 text-[#4B4659]" />
          <span className={stepActive >= 2 ? 'text-[#A78BFA] font-medium' : 'text-[#9E99A8]'}>
            2. Intelligence
          </span>
          <ArrowRight className="h-3 w-3 text-[#4B4659]" />
          <span className={stepActive >= 3 ? 'text-[#E07A5F] font-medium' : 'text-[#9E99A8]'}>
            3. Export
          </span>
        </div>

        {/* Right: Readiness pill, Share, and primary Burnished Copper Export PDF */}
        <div className="flex items-center gap-2 shrink-0">
          {project && scorePct !== null && (
            <span
              title={project.completeness?.disclaimer}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#24212C] bg-[#131217] px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#F5F3EF]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
              {scorePct}%
            </span>
          )}

          {project && (
            <>
              <button
                type="button"
                onClick={handleShareClick}
                className="br-btn-secondary py-1.5 px-2.5 text-[11.5px]"
              >
                {shared ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#34D399]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-[#9E99A8]" />
                    <span className="hidden sm:inline">Share</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!!exportingFormat}
                onClick={onExportPdf}
                className="br-btn-primary py-1.5 px-3 text-[11.5px]"
              >
                <FileDown className="h-3.5 w-3.5" />
                {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
