import { UserButton } from '@clerk/clerk-react'
import {
  FolderKanban,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Settings,
  Sparkles,
  X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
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
    <aside className="flex flex-col h-full w-64 bg-white/90 backdrop-blur border-r border-[#EAE4F2] text-[#302B46] shrink-0">
      {/* Header */}
      <div className="h-[72px] px-5 border-b border-[#EAE4F2] flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="text-left focus:outline-none rounded-lg"
        >
          <BrandLogo showTagline />
        </button>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-full text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46] transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Demo Mode Notice (Lavender for AI / Demo) */}
      {isDemo && (
        <div className="mx-3.5 mt-4 rounded-2xl border border-[#DCCCF5] bg-gradient-to-br from-[#F4EFFC] to-[#FDF0F5] p-3.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A317A]">
            <Sparkles className="h-3.5 w-3.5 text-[#6B4CB0]" />
            DEMO MODE
          </div>
          <p className="text-xs text-[#594A78] leading-snug">
            Read-only sample workspace. Sign in to create and save your own projects.
          </p>
        </div>
      )}

      {/* Primary Nav */}
      <nav aria-label="Main navigation" className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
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
              title={isDemo && item.id === 'create' ? 'Sign in to create your own projects' : undefined}
              className={`relative w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-gradient-to-r from-[#FDF0F5] to-[#F4EFFC] text-[#302B46] font-semibold border border-[#F0CFE0]'
                  : 'text-[#777087] hover:bg-[#FAF7FD] hover:text-[#302B46] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#B0456E]' : 'text-[#8E869F]'
                  }`}
                />
                {item.label}
              </span>
              {item.id === 'projects' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                    isActive
                      ? 'bg-[#F4BBD0] text-[#5C1A35]'
                      : 'bg-[#F4EFFC] text-[#4A317A]'
                  }`}
                >
                  {projectCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3.5 border-t border-[#EAE4F2] space-y-2.5">
        <div className="flex items-center gap-3 px-2 py-1.5">
          {clerkEnabled && !isDemo ? (
            <UserButton appearance={{ elements: { avatarBox: 'h-9 w-9 ring-2 ring-[#DCCCF5]' } }} />
          ) : (
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isDemo
                  ? 'bg-[#DCCCF5] text-[#4A317A]'
                  : 'bg-[#D8E5FA] text-[#254A7C]'
              }`}
            >
              {(user?.name || 'U')[0]}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#302B46] truncate">
              {user?.name || 'Workspace Member'}
            </div>
            <div className="text-xs text-[#777087] truncate">
              {isDemo ? 'Demo visitor (read-only)' : user?.email || 'Authenticated'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOutClick}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-[#EAE4F2] bg-[#FAF8FC] hover:bg-[#FDF0F5] hover:border-[#F4BBD0] px-3 py-2 text-xs font-medium text-[#302B46] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5 text-[#777087]" />
          {isDemo ? 'Exit demo & sign in' : 'Sign out'}
        </button>
      </div>
    </aside>
  )
}
