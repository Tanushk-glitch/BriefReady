import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Menu, Plus, Sparkles } from 'lucide-react'
import LandingPage from './components/LandingPage'
import AuthGate from './components/AuthGate'
import AmbientMeshBackground from './components/AmbientMeshBackground'
import AppSidebar from './components/AppSidebar'
import BrandLogo from './components/BrandLogo'
import DashboardView from './components/DashboardView'
import CreateProjectFlow from './components/CreateProjectFlow'
import ProjectWorkspace from './components/ProjectWorkspace'
import SettingsView from './components/SettingsView'
import ConfirmDialog from './components/ConfirmDialog'
import { ProjectSkeleton } from './components/Skeletons'
import { useAuthBridge } from './hooks/useAuthContext'
import { createApiClient } from './lib/api'
import { exportProjectWithFallback } from './lib/clientExport'

export default function App() {
  const {
    isLoaded,
    isSignedIn,
    isDemo,
    demoToken,
    demoLoading,
    getToken,
    devUser,
    user,
    startDemoSession,
    exitDemoSession,
    signOut,
  } = useAuthBridge()

  const api = useMemo(
    () => createApiClient({ getToken, devUser, demoToken }),
    [getToken, devUser, demoToken]
  )

  const [publicScreen, setPublicScreen] = useState('landing')
  const [demoError, setDemoError] = useState('')

  const [activeView, setActiveView] = useState('overview')
  const [projectTab, setProjectTab] = useState('overview')
  const [projects, setProjects] = useState([])
  const [activeProject, setActiveProject] = useState(null)
  const [pipelineStatus, setPipelineStatus] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [loadingProject, setLoadingProject] = useState(false)
  const [savingOverride, setSavingOverride] = useState(false)
  const [savingBrief, setSavingBrief] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'ok') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3200)
  }, [])

  const loadProjects = useCallback(
    async (query = '') => {
      setLoadingProjects(true)
      try {
        const list = await api.listProjects(query)
        setProjects(list)
        return list
      } catch (err) {
        if (err.status === 401 && isDemo) {
          exitDemoSession()
          setPublicScreen('landing')
          setDemoError('Your demo session expired. Click Try Demo to open a fresh workspace.')
        } else {
          showToast(err.message || 'Could not load projects', 'err')
        }
        return []
      } finally {
        setLoadingProjects(false)
      }
    },
    [api, isDemo, exitDemoSession, showToast]
  )

  const openProject = useCallback(
    async (projectId, initialTab = 'overview') => {
      setActiveView('project')
      setProjectTab(initialTab)
      setLoadingProject(true)
      try {
        const doc = await api.getProject(projectId)
        setActiveProject(doc)
      } catch (err) {
        showToast(err.message || 'Could not open project', 'err')
        setActiveView('overview')
      } finally {
        setLoadingProject(false)
      }
    },
    [api, showToast]
  )

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    setActiveProject(null)
    setActiveView('overview')
    loadProjects('')
    api
      .getPipelineStatus()
      .then((status) => setPipelineStatus(status))
      .catch(() => setPipelineStatus(null))
  }, [isLoaded, isSignedIn, user?.id, isDemo])

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    const timer = setTimeout(() => {
      loadProjects(searchQuery)
    }, 220)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleTryDemo = async () => {
    setDemoError('')
    try {
      await startDemoSession()
      setActiveView('overview')
      showToast('Opened read-only demo workspace')
    } catch (err) {
      setDemoError(err?.message || 'Could not start demo session. Is the backend running?')
    }
  }

  const handleSignOutClick = async () => {
    if (isDemo) {
      exitDemoSession()
      setActiveProject(null)
      setProjects([])
      setPublicScreen('sign-in')
      return
    }
    await signOut()
    setActiveProject(null)
    setProjects([])
    setPublicScreen('landing')
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen br-dark-canvas flex flex-col items-center justify-center gap-3 text-sm font-medium text-[#F9F9F9]">
        <BrandLogo />
        <span className="font-mono text-xs text-[#A7A7A7]">Loading BriefReady…</span>
      </div>
    )
  }

  if (!isSignedIn) {
    if (publicScreen === 'sign-in' || publicScreen === 'sign-up') {
      return (
        <AuthGate
          mode={publicScreen}
          onSwitchMode={(next) => setPublicScreen(next)}
          onBackHome={() => setPublicScreen('landing')}
          onTryDemo={handleTryDemo}
          demoLoading={demoLoading}
          demoError={demoError}
        />
      )
    }

    return (
      <LandingPage
        onGetStarted={() => setPublicScreen('sign-up')}
        onSignIn={() => setPublicScreen('sign-in')}
        onTryDemo={handleTryDemo}
        demoLoading={demoLoading}
        demoError={demoError}
      />
    )
  }

  const handleCreateOrReanalyze = async (payload) => {
    if (activeView === 'reanalyze' && activeProject) {
      const updated = await api.reanalyzeProject(activeProject.id, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      setActiveView('project')
      setProjectTab('analysis')
      showToast(`Re-analyzed request · saved v${updated.current_version}`)
      return
    }

    const created = await api.createProject(payload)
    await loadProjects(searchQuery)
    setActiveProject(created)
    setActiveView('project')
    setProjectTab('overview')
    showToast(`Created "${created.title}"`)
  }

  const handleOverrideRequirement = async (reqId, payload) => {
    if (!activeProject) return
    setSavingOverride(true)
    try {
      const updated = await api.overrideRequirement(activeProject.id, reqId, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      showToast(payload.manual_override ? 'Requirement status updated' : 'Restored original status')
    } catch (err) {
      showToast(err.message || 'Could not update requirement', 'err')
    } finally {
      setSavingOverride(false)
    }
  }

  const handleSaveAnswer = async (questionId, payload) => {
    if (!activeProject) return
    try {
      const updated = await api.answerQuestion(activeProject.id, questionId, payload)
      setActiveProject(updated)
      showToast(payload.answered ? 'Answer logged' : 'Question reopened')
    } catch (err) {
      showToast(err.message || 'Could not update question', 'err')
    }
  }

  const handleSaveBrief = async (payload) => {
    if (!activeProject) return
    setSavingBrief(true)
    try {
      const updated = await api.updateProject(activeProject.id, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      showToast(`Saved brief v${updated.current_version}`)
    } catch (err) {
      showToast(err.message || 'Could not save brief', 'err')
    } finally {
      setSavingBrief(false)
    }
  }

  const handleToggleDeliverable = async (delId, completed) => {
    if (!activeProject) return
    try {
      const updated = await api.toggleDeliverable(activeProject.id, delId, completed)
      setActiveProject(updated)
    } catch (err) {
      showToast(err.message || 'Could not update deliverable', 'err')
    }
  }

  const handleAddDeliverable = async (payload) => {
    if (!activeProject) return
    try {
      const updated = await api.addDeliverable(activeProject.id, payload)
      setActiveProject(updated)
      showToast('Added deliverable')
    } catch (err) {
      showToast(err.message || 'Could not add deliverable', 'err')
    }
  }

  const handleUpdateDeliverable = async (delId, payload) => {
    if (!activeProject) return
    try {
      const updated = await api.updateDeliverable(activeProject.id, delId, payload)
      setActiveProject(updated)
      showToast('Deliverable updated')
    } catch (err) {
      showToast(err.message || 'Could not update deliverable', 'err')
    }
  }

  const handleDeleteDeliverable = async (delId) => {
    if (!activeProject) return
    try {
      const updated = await api.deleteDeliverable(activeProject.id, delId)
      setActiveProject(updated)
      showToast('Deliverable removed')
    } catch (err) {
      showToast(err.message || 'Could not remove deliverable', 'err')
    }
  }

  const handleExport = async (format) => {
    if (!activeProject) return
    setExportingFormat(format)
    try {
      const result = await exportProjectWithFallback({
        api,
        project: activeProject,
        format,
      })
      showToast(result.message, result.mode === 'fallback' ? 'warn' : 'ok')
    } catch (err) {
      showToast(err?.message || 'Export failed', 'err')
    } finally {
      setExportingFormat(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteProject(deleteTarget.id)
      const deletedId = deleteTarget.id
      setDeleteTarget(null)
      if (activeProject?.id === deletedId) {
        setActiveProject(null)
        setActiveView('projects')
      }
      await loadProjects(searchQuery)
      showToast('Project deleted')
    } catch (err) {
      showToast(err.message || 'Could not delete project', 'err')
    } finally {
      setDeleting(false)
    }
  }

  const handleSidebarNavigate = (view) => {
    setActiveView(view)
    if (view !== 'project') setActiveProject(null)
  }

  const topTitle =
    activeView === 'overview'
      ? 'Workspace Overview'
      : activeView === 'projects'
        ? 'My Projects'
        : activeView === 'create'
          ? 'New Project Brief'
          : activeView === 'reanalyze'
            ? 'Re-Analyze Request'
            : activeView === 'settings'
              ? 'Settings & Telemetry'
              : activeProject?.title || 'Project Workspace'

  return (
    <div className="relative min-h-screen flex br-dark-canvas text-[#FFE2D2]">
      <AmbientMeshBackground />
      {/* Desktop Collapsible Frosted Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen shrink-0 z-20">
        <AppSidebar
          activeView={activeView}
          projectCount={projects.length}
          pipelineStatus={pipelineStatus}
          repoContext={activeProject?.repo_context || null}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onNavigate={handleSidebarNavigate}
          onSignOutClick={handleSignOutClick}
        />
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <AppSidebar
              activeView={activeView}
              projectCount={projects.length}
              pipelineStatus={pipelineStatus}
              repoContext={activeProject?.repo_context || null}
              onNavigate={handleSidebarNavigate}
              onCloseMobile={() => setMobileMenuOpen(false)}
              onSignOutClick={handleSignOutClick}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Slim Top Bar */}
        <header className="sticky top-0 z-30 h-12 bg-[#1A0C12]/45 backdrop-blur-2xl border-b border-[#FFE2D2]/[0.14] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-[#A7A7A7] hover:bg-white/[0.06] hover:text-[#F9F9F9]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-xs sm:text-sm font-semibold text-[#F9F9F9] truncate">
              {topTitle}
            </span>
            {activeView === 'project' && activeProject?.current_version != null && (
              <span className="hidden sm:inline-flex rounded-md border border-[#333333] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#D9C3AB]">
                v{activeProject.current_version}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pipelineStatus?.database_mode && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-md border border-[#333333] bg-white/[0.03] px-2 py-1 font-mono text-[10px] text-[#A7A7A7]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {pipelineStatus.database_mode === 'mongodb' ? 'mongodb' : 'local-mem'}
              </span>
            )}
            {!isDemo && activeView !== 'create' && (
              <button
                type="button"
                onClick={() => setActiveView('create')}
                className="br-btn-primary py-1 px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                New Brief
              </button>
            )}
          </div>
        </header>

        {/* Global Demo Banner */}
        {isDemo && (
          <div className="bg-white/[0.04] border-b border-[#D9C3AB]/25 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D9C3AB]">
            <span className="inline-flex items-center gap-2 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-[#E85002]" />
              <strong className="font-mono uppercase tracking-wide">DEMO MODE:</strong>
              <span className="text-[#A7A7A7]">
                Read-only sample workspace isolated from real user accounts.
              </span>
            </span>
            <button
              type="button"
              onClick={handleSignOutClick}
              className="font-semibold text-[#E85002] hover:text-[#F16001] underline underline-offset-2"
            >
              Sign in to save your own
            </button>
          </div>
        )}

        <main className="flex-1 min-w-0">
          {(activeView === 'overview' || activeView === 'projects') && (
            <DashboardView
              user={user}
              isDemo={isDemo}
              projects={projects}
              loading={loadingProjects}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenProject={(id) => openProject(id, 'overview')}
              onCreateProject={() => setActiveView('create')}
              onDeleteRequest={(proj) => setDeleteTarget({ id: proj.id, title: proj.title })}
              showAllMode={activeView === 'projects'}
            />
          )}

          {activeView === 'create' && (
            <CreateProjectFlow
              mode="create"
              onCancel={() => setActiveView('overview')}
              onSubmit={handleCreateOrReanalyze}
            />
          )}

          {activeView === 'reanalyze' && activeProject && (
            <CreateProjectFlow
              mode="reanalyze"
              initialTitle={activeProject.title}
              initialClient={activeProject.client_name}
              initialRequest={activeProject.raw_request}
              initialRepoUrl={activeProject.repo_context?.repo_url || ''}
              initialRepoBranch={activeProject.repo_context?.branch || ''}
              onCancel={() => setActiveView('project')}
              onSubmit={handleCreateOrReanalyze}
            />
          )}

          {activeView === 'project' && (
            loadingProject || !activeProject ? (
              <ProjectSkeleton />
            ) : (
              <ProjectWorkspace
                project={activeProject}
                activeTab={projectTab}
                onTabChange={setProjectTab}
                isDemo={isDemo}
                onBack={() => {
                  setActiveProject(null)
                  setActiveView('projects')
                }}
                onOpenReanalyze={() => setActiveView('reanalyze')}
                onDeleteRequest={() =>
                  setDeleteTarget({ id: activeProject.id, title: activeProject.title })
                }
                onOverrideRequirement={handleOverrideRequirement}
                onSaveAnswer={handleSaveAnswer}
                onSaveBrief={handleSaveBrief}
                onToggleDeliverable={handleToggleDeliverable}
                onAddDeliverable={handleAddDeliverable}
                onUpdateDeliverable={handleUpdateDeliverable}
                onDeleteDeliverable={handleDeleteDeliverable}
                onExport={handleExport}
                savingOverride={savingOverride}
                savingBrief={savingBrief}
                exportingFormat={exportingFormat}
              />
            )
          )}

          {activeView === 'settings' && (
            <SettingsView api={api} onSignOut={handleSignOutClick} />
          )}
        </main>
      </div>

      {/* Delete Project Confirmation Dialog */}
      {deleteTarget && (
        <ConfirmDialog
          title="Delete project?"
          description={`"${deleteTarget.title}" and all its requirements, notes, versions, and deliverables will be permanently removed from your workspace.`}
          confirmLabel="Delete project"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold backdrop-blur-xl br-fade-in ${
            toast.type === 'err'
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
              : toast.type === 'warn'
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-100'
                : 'border-[#E85002]/50 bg-black/85 text-[#F9F9F9]'
          }`}
        >
          {toast.type === 'err' ? (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : toast.type === 'warn' ? (
            <AlertCircle className="h-4 w-4 text-amber-300 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#E85002] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}
