import { UserButton } from '@clerk/react'
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import PipelineTelemetry from './PipelineTelemetry'
import { useAuthBridge } from '../hooks/useAuthContext'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'create', label: 'Create Project', icon: PlusCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function AppSidebar({
  activeView,
  projectCount,
  pipelineStatus,
  repoContext,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onCloseMobile,
  onSignOutClick,
}) {
  const { clerkEnabled, user, isDemo } = useAuthBridge()

  const handleNav = (id) => {
    onNavigate(id)
    if (onCloseMobile) onCloseMobile()
  }

  return (
    <aside
      className={`flex flex-col h-full bg-[#1A0C12]/45 backdrop-blur-2xl border-r border-[#FFE2D2]/[0.14] text-[#FFE2D2] shrink-0 transition-all duration-200 ${
        collapsed ? 'w-[68px]' : 'w-60'
      }`}
    >
      {/* Header */}
      <div className="h-12 px-3.5 border-b border-[#333333] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="text-left focus:outline-none rounded-lg min-w-0"
          title="BriefReady"
        >
          <BrandLogo compact={collapsed} />
        </button>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#A7A7A7] hover:bg-white/[0.08] hover:text-[#F9F9F9] transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex p-1 rounded-lg text-[#646464] hover:bg-white/[0.06] hover:text-[#F9F9F9] transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )
        )}
      </div>

      {/* Demo Mode Notice */}
      {isDemo && !collapsed && (
        <div className="mx-3 mt-3 rounded-xl border border-[#D9C3AB]/30 bg-white/[0.04] p-2.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D9C3AB]">
            <Sparkles className="h-3 w-3 text-[#E85002]" />
            DEMO MODE
          </div>
          <p className="text-[11px] text-[#A7A7A7] leading-snug">
            Read-only sample workspace. Sign in to create and save projects.
          </p>
        </div>
      )}

      {/* Primary Nav */}
      <nav aria-label="Main navigation" className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive =
            activeView === item.id ||
            (activeView === 'project' && item.id === 'projects')
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              disabled={isDemo && item.id === 'create'}
              title={
                isDemo && item.id === 'create'
                  ? 'Sign in to create your own projects'
                  : collapsed
                    ? item.label
                    : undefined
              }
              className={`relative w-full flex items-center ${
                collapsed ? 'justify-center px-2' : 'justify-between px-3'
              } gap-2.5 rounded-xl py-2 text-xs sm:text-[13px] font-medium transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-[#F15A3A]/20 text-[#FFFFFF] font-semibold border border-[#F15A3A]/55'
                  : 'text-[#FFE2D2]/70 hover:bg-[#FFE2D2]/[0.07] hover:text-[#FFE2D2] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#E85002]' : 'text-[#646464]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.id === 'projects' && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-[#E85002] text-[#F9F9F9]'
                      : 'bg-white/[0.06] text-[#A7A7A7]'
                  }`}
                >
                  {projectCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Compact Pipeline Telemetry */}
      {!collapsed && pipelineStatus && (
        <div className="px-2.5 pb-2.5">
          <PipelineTelemetry pipelineStatus={pipelineStatus} repoContext={repoContext} compact />
        </div>
      )}

      {/* Account Footer */}
      <div className="p-2.5 border-t border-[#333333] space-y-2">
        <div className={`flex items-center gap-2.5 px-1.5 py-1 ${collapsed ? 'justify-center' : ''}`}>
          {clerkEnabled && !isDemo ? (
            <UserButton appearance={{ elements: { avatarBox: 'h-7 w-7 ring-1 ring-[#E85002]/50' } }} />
          ) : (
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold border ${
                isDemo
                  ? 'bg-[#E85002]/20 text-[#F16001] border-[#E85002]/40'
                  : 'bg-white/[0.08] text-[#D9C3AB] border-white/15'
              }`}
            >
              {(user?.name || 'U')[0]}
            </span>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#F9F9F9] truncate">
                {user?.name || 'Workspace Member'}
              </div>
              <div className="text-[11px] text-[#646464] truncate font-mono">
                {isDemo ? 'demo (read-only)' : user?.email || 'authenticated'}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOutClick}
          title={isDemo ? 'Exit demo & sign in' : 'Sign out'}
          className={`w-full flex items-center justify-center gap-2 rounded-xl border border-[#333333] bg-white/[0.04] hover:bg-white/[0.08] hover:border-[#E85002]/50 px-2.5 py-1.5 text-xs font-medium text-[#A7A7A7] hover:text-[#F9F9F9] transition-colors`}
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && <span>{isDemo ? 'Exit demo & sign in' : 'Sign out'}</span>}
        </button>
      </div>
    </aside>
  )
}
