import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FolderOpen,
  GitBranch,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { PROJECT_STATUS_META } from '../lib/constants'
import { formatShortDate } from '../lib/utils'
import { DashboardSkeleton } from './Skeletons'

export default function DashboardView({
  user,
  isDemo,
  projects,
  loading,
  searchQuery,
  onSearchChange,
  onOpenProject,
  onCreateProject,
  onDeleteRequest,
  showAllMode = false,
}) {
  const [statusFilter, setStatusFilter] = useState('all')

  const stats = useMemo(() => {
    const total = projects.length
    const needsClarification = projects.filter((p) => p.status === 'needs_clarification').length
    const inReview = projects.filter((p) => p.status === 'in_review').length
    const ready = projects.filter((p) => p.status === 'ready_to_confirm').length
    const avgScore =
      total > 0
        ? Math.round(projects.reduce((acc, p) => acc + (p.completeness_pct || 0), 0) / total)
        : 0
    return { total, needsClarification, inReview, ready, avgScore }
  }, [projects])

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return projects
    return projects.filter((p) => p.status === statusFilter)
  }, [projects, statusFilter])

  if (loading && projects.length === 0) {
    return <DashboardSkeleton />
  }

  const firstName = (user?.name || 'there').split(' ')[0]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6 br-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F9F9F9]">
            {showAllMode ? 'My Projects' : `Welcome back, ${firstName}`}
          </h1>
          <p className="text-xs sm:text-sm text-[#A7A7A7]">
            {showAllMode
              ? 'Search, filter, and open any client brief in your workspace.'
              : isDemo
                ? 'Explore pre-analyzed sample briefs to see how BriefReady catches risks and gaps.'
                : 'Track client brief clarity, open questions, and deliverables in one place.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          disabled={isDemo}
          title={isDemo ? 'Sign in to create your own projects' : undefined}
          className="br-btn-primary shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Overview Stats */}
      {!showAllMode && (
        <section className="space-y-2">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="br-glass p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#A7A7A7]">
                <span>Total projects</span>
                <FolderOpen className="h-4 w-4 text-[#D9C3AB]" />
              </div>
              <div className="text-2xl font-bold font-mono text-[#F9F9F9] tabular-nums">
                {stats.total}
              </div>
            </div>

            <div className="br-glass p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-rose-200">
                <span>Needs clarification</span>
                <AlertCircle className="h-4 w-4 text-rose-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-rose-300 tabular-nums">
                {stats.needsClarification}
              </div>
            </div>

            <div className="br-glass p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-amber-200">
                <span>In review</span>
                <Clock className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
                {stats.inReview}
              </div>
            </div>

            <div className="br-glass p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-emerald-200">
                <span>Avg. brief coverage</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-300 tabular-nums">
                {stats.avgScore}%
              </div>
            </div>
          </div>
          <p className="text-[11px] text-[#646464]">
            Coverage is an indicative metric based on confirmed vs. missing fields — it does not guarantee project readiness or delivery outcomes.
          </p>
        </section>
      )}

      {/* Search & Filters */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#646464]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by project title, client, or request…"
              className="br-input pl-9 py-2 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'needs_clarification', label: 'Needs clarification' },
              { id: 'in_review', label: 'In review' },
              { id: 'ready_to_confirm', label: 'Ready' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setStatusFilter(chip.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === chip.id
                    ? 'border-[#E85002] bg-[#E85002] text-[#F9F9F9]'
                    : 'border-[#333333] bg-white/[0.04] text-[#A7A7A7] hover:bg-white/[0.08] hover:text-[#F9F9F9]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Project List or Empty State */}
        {filtered.length === 0 ? (
          <div className="br-glass p-8 text-center space-y-3.5">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 text-[#E85002]">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#F9F9F9]">
                {searchQuery || statusFilter !== 'all'
                  ? 'No matching projects'
                  : 'Create your first project brief'}
              </h2>
              <p className="text-xs sm:text-sm text-[#A7A7A7] max-w-md mx-auto">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try clearing your search term or status filter.'
                  : 'Paste a client email, chat message, or RFP note to get confirmed requirements, risks, clarification questions, and an exportable brief.'}
              </p>
            </div>
            {!searchQuery && statusFilter === 'all' && !isDemo && (
              <button type="button" onClick={onCreateProject} className="br-btn-primary">
                <Plus className="h-4 w-4" />
                Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-3.5">
            {filtered.map((proj) => {
              const status =
                PROJECT_STATUS_META[proj.status] || PROJECT_STATUS_META.needs_clarification
              return (
                <div
                  key={proj.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenProject(proj.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onOpenProject(proj.id)
                    }
                  }}
                  className="br-glass p-5 text-left hover:border-[#E85002]/60 hover:bg-white/[0.06] transition-all cursor-pointer flex flex-col justify-between gap-3.5 group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-[#F9F9F9] truncate group-hover:text-[#F16001] transition-colors">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-[#646464] mt-0.5">
                          {proj.client_name || 'Client name not set'} · Updated{' '}
                          {formatShortDate(proj.updated_at)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badge}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#A7A7A7]">
                        <span>Indicative brief coverage</span>
                        <span className="font-mono font-bold tabular-nums text-[#F9F9F9]">
                          {proj.completeness_pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#C10801] via-[#E85002] to-[#D9C3AB] rounded-full transition-all duration-300"
                          style={{ width: `${proj.completeness_pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#333333] text-xs">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                      <span className="text-emerald-300">{proj.confirmed_count} confirmed</span>
                      <span className="text-amber-300">{proj.unclear_count} unclear</span>
                      <span className="text-rose-300">{proj.missing_count} missing</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {proj.repo_slug && (
                        <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                          <GitBranch className="h-2.5 w-2.5" />
                          {proj.repo_slug}
                        </span>
                      )}
                      <span className="rounded-md border border-[#333333] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#D9C3AB]">
                        v{proj.current_version}
                      </span>
                      {!isDemo && (
                        <button
                          type="button"
                          aria-label={`Delete ${proj.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteRequest(proj)
                          }}
                          className="p-1.5 rounded-lg text-[#646464] hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
