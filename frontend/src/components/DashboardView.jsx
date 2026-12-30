import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FolderOpen,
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
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8 br-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#302B46]">
            {showAllMode ? 'My Projects' : `Welcome back, ${firstName}`}
          </h1>
          <p className="text-sm text-[#777087]">
            {showAllMode
              ? 'Search, filter, and open any client brief in your workspace.'
              : isDemo
                ? 'Explore two pre-analyzed sample briefs to see how BriefReady catches risks and gaps.'
                : 'Track client brief clarity, open questions, and deliverables in one place.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateProject}
          disabled={isDemo}
          title={isDemo ? 'Sign in to create your own projects' : undefined}
          className="br-btn-primary shrink-0 self-start sm:self-auto px-5 py-2.5"
        >
          <Plus className="h-4 w-4 text-[#F4BBD0]" />
          New Project
        </button>
      </div>

      {/* Overview Stats (carefully differentiated pastel surfaces) */}
      {!showAllMode && (
        <section className="space-y-2.5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl border border-[#C4D8F6] bg-[#EFF5FD] p-5 space-y-2 shadow-card">
              <div className="flex items-center justify-between text-xs font-semibold text-[#254A7C]">
                <span>Total projects</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#254A7C] shadow-sm">
                  <FolderOpen className="h-4 w-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-[#302B46] tabular-nums">{stats.total}</div>
            </div>

            <div className="rounded-3xl border border-[#F0B4CA] bg-[#FDF0F5] p-5 space-y-2 shadow-card">
              <div className="flex items-center justify-between text-xs font-semibold text-[#7D2949]">
                <span>Needs clarification</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#C95C84] shadow-sm">
                  <AlertCircle className="h-4 w-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-[#7D2949] tabular-nums">
                {stats.needsClarification}
              </div>
            </div>

            <div className="rounded-3xl border border-[#F7C5AE] bg-[#FFF1EA] p-5 space-y-2 shadow-card">
              <div className="flex items-center justify-between text-xs font-semibold text-[#7C3A20]">
                <span>In review</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#D97A52] shadow-sm">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-[#7C3A20] tabular-nums">
                {stats.inReview}
              </div>
            </div>

            <div className="rounded-3xl border border-[#B6E0CC] bg-[#EEF8F3] p-5 space-y-2 shadow-card">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E5640]">
                <span>Avg. brief coverage</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#348A67] shadow-sm">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-[#1E5640] tabular-nums">
                {stats.avgScore}%
              </div>
            </div>
          </div>
          <p className="text-xs text-[#777087]">
            Coverage is an indicative metric based on confirmed vs. missing fields — it does not guarantee project readiness or delivery outcomes.
          </p>
        </section>
      )}

      {/* Search & Filters */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9B93AD]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by project title, client, or request…"
              className="br-input pl-10 rounded-full"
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
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === chip.id
                    ? 'border-[#302B46] bg-[#302B46] text-white'
                    : 'border-[#EAE4F2] bg-white/90 text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Project List or Empty State */}
        {filtered.length === 0 ? (
          <div className="br-card rounded-3xl p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4EFFC] text-[#4A317A]">
              <FolderOpen className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#302B46]">
                {searchQuery || statusFilter !== 'all'
                  ? 'No matching projects'
                  : 'Create your first project brief'}
              </h2>
              <p className="text-sm text-[#777087] max-w-md mx-auto">
                {searchQuery || statusFilter !== 'all'
                  ? 'Try clearing your search term or status filter.'
                  : 'Paste a client email, chat message, or RFP note to get confirmed requirements, risks, clarification questions, and an exportable brief.'}
              </p>
            </div>
            {!searchQuery && statusFilter === 'all' && !isDemo && (
              <button type="button" onClick={onCreateProject} className="br-btn-primary">
                <Plus className="h-4 w-4 text-[#F4BBD0]" />
                Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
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
                  className="br-card rounded-3xl p-6 text-left hover:border-[#F4BBD0] transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#302B46] truncate group-hover:text-[#7D2949] transition-colors">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-[#777087] mt-0.5">
                          {proj.client_name || 'Client name not set'} · Updated{' '}
                          {formatShortDate(proj.updated_at)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.badge}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#777087]">
                        <span>Indicative brief coverage</span>
                        <span className="font-bold tabular-nums text-[#302B46]">
                          {proj.completeness_pct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#F4EFFC] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#F4BBD0] via-[#DCCCF5] to-[#CDEBDD] rounded-full transition-all duration-300"
                          style={{ width: `${proj.completeness_pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F1ECF7] text-xs">
                    <div className="flex flex-wrap items-center gap-3 font-semibold">
                      <span className="text-[#1E5640]">{proj.confirmed_count} confirmed</span>
                      <span className="text-[#7C3A20]">{proj.unclear_count} unclear</span>
                      <span className="text-[#7D2949]">{proj.missing_count} missing</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#F4EFFC] px-2 py-0.5 font-mono text-[#4A317A] font-medium">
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
                          className="p-1.5 rounded-full text-[#9B93AD] hover:text-[#7D2949] hover:bg-[#FDF0F5] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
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
