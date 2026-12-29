import { UserButton } from '@clerk/clerk-react'
import { Plus, Search, Trash2, Users } from 'lucide-react'
import BrandLogo from './BrandLogo'
import PipelineTelemetry from './PipelineTelemetry'
import { PROJECT_STATUS_META } from '../lib/constants'
import { formatShortDate } from '../lib/utils'
import { useAuthBridge } from '../hooks/useAuthContext'

export default function LeftRail({
  projects,
  activeProjectId,
  activeTelemetry,
  pipelineStatus,
  searchQuery,
  onSearchChange,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  loadingProjects,
}) {
  const { clerkEnabled, user, devUsers, switchDevUser } = useAuthBridge()

  return (
    <aside className="flex flex-col h-full bg-[#0F172A] border-r border-[#1E293B] min-h-0">
      {/* Logo & CTA */}
      <div className="p-4 space-y-3 border-b border-[#1E293B]">
        <BrandLogo />
        <button
          type="button"
          onClick={onNewProject}
          className="br-btn-primary w-full py-2.5 text-xs shadow-sm"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          New Project
        </button>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search projects…"
            className="br-input pl-8 py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Project List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5 min-h-0">
        <div className="px-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
          <span>Projects</span>
          <span className="font-mono text-slate-400">{projects.length}</span>
        </div>

        {loadingProjects && projects.length === 0 ? (
          <div className="space-y-2 px-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-[#111827] animate-pulse border border-[#1E293B]" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#1E293B] bg-[#0B1220]/60 p-4 text-center">
            <p className="text-xs text-slate-400">
              {searchQuery ? 'No matching projects.' : 'No briefs yet.'}
            </p>
            {!searchQuery && (
              <p className="text-[11px] text-slate-500 mt-1">
                Click <span className="text-sky-300 font-medium">+ New Project</span> to analyze a client request.
              </p>
            )}
          </div>
        ) : (
          projects.map((proj) => {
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
                className={`group relative rounded-lg border px-2.5 py-2.5 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-sky-500/10 border-sky-500/40'
                    : 'bg-[#111827]/70 border-[#1E293B] hover:bg-[#111827] hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${statusMeta.dot}`}
                      title={statusMeta.label}
                    />
                    <span
                      className={`text-xs font-semibold truncate ${
                        isActive ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {proj.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${proj.title}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteProject(proj.id, proj.title)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-500 hover:text-rose-400 transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-slate-400">
                  <span className="truncate">{proj.client_name || 'Client TBC'}</span>
                  <span className="font-mono text-slate-500 shrink-0">
                    v{proj.current_version} · {formatShortDate(proj.updated_at)}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2 text-[10px] font-mono">
                  <span className="text-emerald-400">{proj.confirmed_count}C</span>
                  <span className="text-amber-400">{proj.unclear_count}U</span>
                  <span className="text-rose-400">{proj.missing_count}M</span>
                  {proj.risk_count > 0 && (
                    <span className="ml-auto rounded bg-rose-500/15 px-1 text-[9.5px] text-rose-300 border border-rose-500/25">
                      {proj.risk_count} risk{proj.risk_count > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Telemetry + Profile */}
      <div className="p-3 border-t border-[#1E293B] space-y-2.5 bg-[#0F172A]">
        <PipelineTelemetry telemetry={activeTelemetry} pipelineStatus={pipelineStatus} />

        <div className="rounded-lg bg-[#111827] border border-[#1E293B] px-2.5 py-2 flex items-center gap-2.5">
          {clerkEnabled ? (
            <UserButton
              appearance={{
                elements: { avatarBox: 'h-7 w-7' },
              }}
            />
          ) : (
            <div className="h-7 w-7 shrink-0 rounded-full bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-[11px] font-bold text-sky-300">
              {(user?.name || 'L')[0]}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-semibold text-slate-200 truncate">
              {user?.name || 'Local User'}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {clerkEnabled ? user?.email || 'Clerk authenticated' : 'Dev session (owner scoped)'}
            </div>
          </div>
        </div>

        {/* Convenient owner-isolation switcher when Clerk keys aren't set yet */}
        {!clerkEnabled && devUsers && (
          <div className="flex items-center gap-1.5 px-1">
            <Users className="h-3 w-3 text-slate-500 shrink-0" />
            <select
              value={user?.id}
              onChange={(e) => switchDevUser(e.target.value)}
              aria-label="Switch local owner account"
              className="flex-1 bg-[#0B1220] border border-[#1E293B] rounded px-1.5 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-sky-500/60"
            >
              {devUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </aside>
  )
}
