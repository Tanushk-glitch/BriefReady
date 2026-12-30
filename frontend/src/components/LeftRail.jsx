import { useState } from 'react'
import { UserButton } from '@clerk/clerk-react'
import { Plus, Search, Settings, Trash2, X } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { PROJECT_STATUS_META } from '../lib/constants'
import { useAuthBridge } from '../hooks/useAuthContext'

export default function LeftRail({
  projects,
  activeProjectId,
  searchQuery,
  onSearchChange,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  loadingProjects,
  onCloseMobile,
}) {
  const { clerkEnabled, user, devUsers, switchDevUser } = useAuthBridge()
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <aside className="flex flex-col h-full w-[200px] bg-[#0C0B0E] border-r border-[#24212C] min-h-0 select-none">
      {/* Minimal Brand & New Project CTA */}
      <div className="px-3 pt-3.5 pb-3 space-y-3 border-b border-[#24212C]">
        <div className="flex items-center justify-between gap-1">
          <BrandLogo />
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 rounded text-[#9E99A8] hover:text-[#F5F3EF]"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E07A5F]/40 bg-[#131217] hover:bg-[#1A1821] hover:border-[#E07A5F] text-[#F5F3EF] font-medium text-xs py-1.5 px-2.5 transition-colors"
        >
          <Plus className="h-3.5 w-3.5 text-[#E07A5F]" strokeWidth={2.2} />
          New Project
        </button>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#6B6678]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search…"
            className="w-full bg-[#131217] border border-[#24212C] rounded-md pl-7 pr-2.5 py-1 text-[11.5px] text-[#F5F3EF] placeholder-[#6B6678] focus:outline-none focus:border-[#E07A5F]/70 transition-colors"
          />
        </div>
      </div>

      {/* Clean Project List */}
      <div className="flex-1 overflow-y-auto py-2.5 min-h-0">
        <div className="px-3 pb-1.5 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.06em] text-[#6B6678]">
          <span>Projects</span>
          <span className="font-mono text-[#9E99A8]">{projects.length}</span>
        </div>

        {loadingProjects && projects.length === 0 ? (
          <div className="space-y-1 px-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-[#131217] animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="px-3 py-6 text-center">
            <p className="text-[11px] text-[#9E99A8]">
              {searchQuery ? 'No matching projects.' : 'No briefs yet.'}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5 px-1.5">
            {projects.map((proj) => {
              const isActive = proj.id === activeProjectId
              const statusMeta =
                PROJECT_STATUS_META[proj.status] || PROJECT_STATUS_META.needs_clarification
              return (
                <div
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelectProject(proj.id)
                  }}
                  className={`group relative flex items-center justify-between gap-1.5 rounded-md px-2.5 py-2 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#1A1821] text-[#F5F3EF]'
                      : 'text-[#9E99A8] hover:bg-[#131217] hover:text-[#F5F3EF]'
                  }`}
                >
                  {/* Burnished Copper active left indicator bar */}
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-[#E07A5F]" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${statusMeta.dot}`}
                        title={statusMeta.label}
                      />
                      <span className="text-[12px] font-medium truncate">
                        {proj.title}
                      </span>
                    </div>
                    <div className="mt-0.5 pl-3 flex items-center justify-between text-[10px] text-[#6B6678]">
                      <span className="truncate">{proj.client_name || 'Client TBC'}</span>
                      <span className="font-mono shrink-0 ml-1">v{proj.current_version}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label={`Delete ${proj.title}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteProject(proj.id, proj.title)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#6B6678] hover:text-[#F43F5E] transition-opacity shrink-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Clean User Footer */}
      <div className="relative p-2.5 border-t border-[#24212C] bg-[#0C0B0E]">
        {settingsOpen && !clerkEnabled && devUsers && (
          <div className="absolute bottom-full left-2 right-2 mb-1.5 rounded-md border border-[#24212C] bg-[#131217] p-2 space-y-1.5 z-20">
            <div className="text-[10px] font-medium uppercase tracking-wider text-[#9E99A8]">
              Workspace Account
            </div>
            <select
              value={user?.id}
              onChange={(e) => {
                switchDevUser(e.target.value)
                setSettingsOpen(false)
              }}
              aria-label="Switch local owner account"
              className="w-full bg-[#0C0B0E] border border-[#24212C] rounded px-2 py-1 text-[11px] text-[#F5F3EF] focus:outline-none focus:border-[#E07A5F]/60"
            >
              {devUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2 px-1 py-0.5">
          {clerkEnabled ? (
            <UserButton
              appearance={{
                elements: { avatarBox: 'h-6 w-6' },
              }}
            />
          ) : (
            <div className="h-6 w-6 shrink-0 rounded-full bg-[#131217] border border-[#E07A5F]/40 flex items-center justify-center text-[10px] font-semibold text-[#E07A5F]">
              {(user?.name || 'L')[0]}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-medium text-[#F5F3EF] truncate">
              {user?.name || 'Local User'}
            </div>
            <div className="text-[9.5px] text-[#6B6678] truncate">
              {clerkEnabled ? user?.email || 'Authenticated' : 'Workspace Member'}
            </div>
          </div>

          {!clerkEnabled && (
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              title="Switch workspace account"
              className="p-1 rounded text-[#9E99A8] hover:text-[#F5F3EF] hover:bg-[#1A1821] transition-colors"
              aria-label="Account settings"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
