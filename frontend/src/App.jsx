import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Menu, Sparkles } from 'lucide-react'
import LandingPage from './components/LandingPage'
import AuthGate from './components/AuthGate'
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
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [loadingProject, setLoadingProject] = useState(false)
  const [savingOverride, setSavingOverride] = useState(false)
  const [savingBrief, setSavingBrief] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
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
      <div className="min-h-screen br-pastel-canvas flex flex-col items-center justify-center gap-3 text-sm font-medium text-[#302B46]">
        <BrandLogo />
        <span>Loading BriefReady…</span>
      </div>
    )
  }

  if (!isSignedIn) {
    if (publicScreen === 'sign-in' || publicScreen === 'sign-up') {
      return (
        <AuthGate
          mode={publicScreen}
          onSwitchMode={setPublicScreen}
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
      setActiveView('project')
      setProjectTab('analysis')
      await loadProjects(searchQuery)
      showToast(`Re-analyzed and saved as v${updated.current_version}`)
      return
    }
    const created = await api.createProject(payload)
    setActiveProject(created)
    setActiveView('project')
    setProjectTab('overview')
    await loadProjects(searchQuery)
    showToast(`Created brief: ${created.title}`)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.deleteProject(deleteTarget.id)
      if (activeProject?.id === deleteTarget.id) {
        setActiveProject(null)
        setActiveView('overview')
      }
      await loadProjects(searchQuery)
      showToast(`Deleted "${deleteTarget.title}"`)
      setDeleteTarget(null)
    } catch (err) {
      showToast(err.message || 'Could not delete project', 'err')
    } finally {
      setDeleting(false)
    }
  }

  const handleOverrideRequirement = async (reqId, payload) => {
    if (!activeProject) return
    setSavingOverride(true)
    try {
      const updated = await api.overrideRequirement(activeProject.id, reqId, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      showToast(
        payload.manual_override
          ? 'Updated requirement status (original preserved)'
          : 'Restored original status'
      )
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
      showToast(payload.answered ? 'Question marked answered' : 'Question reopened')
    } catch (err) {
      showToast(err.message || 'Could not save answer', 'err')
    }
  }

  const handleSaveBrief = async (payload) => {
    if (!activeProject) return
    setSavingBrief(true)
    try {
      const updated = await api.updateProject(activeProject.id, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      showToast(`Saved brief version v${updated.current_version}`)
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
      showToast('Updated deliverable')
    } catch (err) {
      showToast(err.message || 'Could not update deliverable', 'err')
    }
  }

  const handleDeleteDeliverable = async (delId) => {
    if (!activeProject) return
    try {
      const updated = await api.deleteDeliverable(activeProject.id, delId)
      setActiveProject(updated)
      showToast('Removed deliverable')
    } catch (err) {
      showToast(err.message || 'Could not remove deliverable', 'err')
    }
  }

  const handleExport = async (format) => {
    if (!activeProject) return
    setExportingFormat(format)
    try {
      await api.downloadExport(activeProject.id, format, activeProject.title)
      showToast(`Exported ${format.toUpperCase()} brief`)
    } catch (err) {
      showToast(err.message || 'Export failed', 'err')
    } finally {
      setExportingFormat(null)
    }
  }

  const handleSidebarNavigate = (view) => {
    setActiveView(view)
    if (view !== 'project') setActiveProject(null)
  }

  return (
    <div className="min-h-screen flex br-pastel-canvas text-[#302B46]">
      {/* Desktop Frosted White Sidebar */}
      <div className="hidden lg:block sticky top-0 h-screen shrink-0">
        <AppSidebar
          activeView={activeView}
          projectCount={projects.length}
          onNavigate={handleSidebarNavigate}
          onSignOutClick={handleSignOutClick}
        />
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#302B46]/35 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <AppSidebar
              activeView={activeView}
              projectCount={projects.length}
              onNavigate={handleSidebarNavigate}
              onCloseMobile={() => setMobileMenuOpen(false)}
              onSignOutClick={handleSignOutClick}
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/90 backdrop-blur border-b border-[#EAE4F2] px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-full text-[#302B46] hover:bg-[#FDF0F5]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo />
          <div className="w-9" />
        </header>

        {/* Global Demo Banner (Lavender) */}
        {isDemo && (
          <div className="bg-gradient-to-r from-[#F4EFFC] via-[#FDF0F5] to-[#EFF5FD] border-b border-[#DCCCF5] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#4A317A]">
            <span className="inline-flex items-center gap-2 font-medium">
              <Sparkles className="h-4 w-4 text-[#6B4CB0]" />
              <strong>DEMO MODE:</strong> Exploring a read-only sample workspace isolated from real user accounts.
            </span>
            <button
              type="button"
              onClick={handleSignOutClick}
              className="font-bold text-[#302B46] underline underline-offset-2 hover:text-[#4A317A]"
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
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border px-5 py-3 text-sm font-semibold shadow-elevated br-fade-in ${
            toast.type === 'err'
              ? 'border-[#F0B4CA] bg-[#FDF0F5] text-[#7D2949]'
              : 'border-[#302B46] bg-[#302B46] text-white'
          }`}
        >
          {toast.type === 'err' ? (
            <AlertCircle className="h-4 w-4 text-[#C95C84] shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#CDEBDD] shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}
