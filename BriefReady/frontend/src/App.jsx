import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckSquare,
  FolderKanban,
  Layers,
  Plus,
  Sparkles,
} from 'lucide-react'
import LeftRail from './components/LeftRail'
import CenterPane from './components/CenterPane'
import RightPane from './components/RightPane'
import NewProjectModal from './components/NewProjectModal'
import AuthGate from './components/AuthGate'
import BrandLogo from './components/BrandLogo'
import { useAuthBridge } from './hooks/useAuthContext'
import { createApiClient } from './lib/api'
import { SAMPLE_REQUESTS } from './lib/constants'

export default function App() {
  const { isLoaded, isSignedIn, getToken, devUser, user, clerkEnabled } = useAuthBridge()
  const api = useMemo(() => createApiClient({ getToken, devUser }), [getToken, devUser])

  const [projects, setProjects] = useState([])
  const [activeProject, setActiveProject] = useState(null)
  const [pipelineStatus, setPipelineStatus] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [savingOverride, setSavingOverride] = useState(false)
  const [savingBrief, setSavingBrief] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [modalState, setModalState] = useState(null) // null | { mode: 'create' | 'reanalyze' }
  const [mobileTab, setMobileTab] = useState('matrix') // 'projects' | 'matrix' | 'actions'
  const [toast, setToast] = useState(null) // { type: 'ok' | 'err', message }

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
        showToast(err.message || 'Could not load projects', 'err')
        return []
      } finally {
        setLoadingProjects(false)
      }
    },
    [api, showToast]
  )

  const selectProject = useCallback(
    async (projectId) => {
      try {
        const doc = await api.getProject(projectId)
        setActiveProject(doc)
        setMobileTab('matrix')
      } catch (err) {
        showToast(err.message || 'Could not open project', 'err')
      }
    },
    [api, showToast]
  )

  // Initial load + reload cleanly when user/dev-account changes (owner_id isolation)
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    setActiveProject(null)
    api.getPipelineStatus().then(setPipelineStatus).catch(() => {})
    loadProjects('').then((list) => {
      if (list.length > 0) {
        selectProject(list[0].id)
      }
    })
  }, [isLoaded, isSignedIn, user?.id])

  // Debounced server-side search
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    const timer = setTimeout(() => {
      loadProjects(searchQuery)
    }, 220)
    return () => clearTimeout(timer)
  }, [searchQuery])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex items-center justify-center text-slate-400 text-xs">
        Initializing BriefReady workspace…
      </div>
    )
  }

  if (clerkEnabled && !isSignedIn) {
    return <AuthGate />
  }

  const handleCreateOrReanalyze = async (payload) => {
    if (modalState?.mode === 'reanalyze' && activeProject) {
      const updated = await api.reanalyzeProject(activeProject.id, payload)
      setActiveProject(updated)
      await loadProjects(searchQuery)
      showToast(`Re-analyzed and saved as v${updated.current_version}`)
      return
    }
    const created = await api.createProject(payload)
    setActiveProject(created)
    await loadProjects(searchQuery)
    setMobileTab('matrix')
    showToast(`Brief created: ${created.title}`)
  }

  const handleQuickSampleCreate = async (sample) => {
    try {
      const created = await api.createProject({
        title: sample.title,
        client_name: sample.client,
        raw_request: sample.text,
      })
      setActiveProject(created)
      await loadProjects(searchQuery)
      showToast(`Analyzed sample: ${created.title}`)
    } catch (err) {
      showToast(err.message || 'Could not analyze sample', 'err')
    }
  }

  const handleDeleteProject = async (id, title) => {
    try {
      await api.deleteProject(id)
      const list = await loadProjects(searchQuery)
      if (activeProject?.id === id) {
        if (list.length > 0) {
          selectProject(list[0].id)
        } else {
          setActiveProject(null)
        }
      }
      showToast(`Deleted "${title}"`)
    } catch (err) {
      showToast(err.message || 'Delete failed', 'err')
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
          ? `Overridden to ${payload.manual_override} (original AI status preserved)`
          : 'Restored original AI classification'
      )
    } catch (err) {
      showToast(err.message || 'Override failed', 'err')
    } finally {
      setSavingOverride(false)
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
      showToast('Added deliverable item')
    } catch (err) {
      showToast(err.message || 'Could not add deliverable', 'err')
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

  const emptyState = (
    <main className="h-full overflow-y-auto flex items-center justify-center p-6 bg-[#0B1220]">
      <div className="max-w-xl w-full rounded-2xl border border-[#1E293B] bg-[#0F172A] p-7 space-y-5 shadow-panel">
        <BrandLogo />
        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-white">
            Turn one messy client request into an evidence-backed brief.
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Paste an email, RFP note, or Slack message. BriefReady highlights verbatim source
            spans, flags vague terms and contradictions, generates prioritized clarification
            questions, and builds a versioned exportable brief — with zero hallucinated scope.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ mode: 'create' })}
          className="br-btn-primary w-full py-2.5 text-xs"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Paste Client Request &amp; Analyze
        </button>

        <div className="space-y-2 pt-2 border-t border-[#1E293B]">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
            Or launch a live demo brief instantly
          </p>
          <div className="grid gap-2">
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleQuickSampleCreate(sample)}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1E293B] px-3.5 py-2.5 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {sample.title}
                  </div>
                  <div className="text-[10.5px] text-slate-400">{sample.label}</div>
                </div>
                <Sparkles className="h-4 w-4 text-sky-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  )

  return (
    <div className="h-screen w-full flex flex-col bg-[#0B1220] text-slate-100 overflow-hidden">
      {/* Mobile Header + Responsive Tab Switcher */}
      <div className="lg:hidden border-b border-[#1E293B] bg-[#0F172A] px-3 py-2 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setModalState({ mode: 'create' })}
            className="br-btn-primary py-1.5 px-2.5 text-[11px]"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B1220] border border-[#1E293B] p-1">
          {[
            { id: 'projects', label: 'Projects', icon: FolderKanban },
            { id: 'matrix', label: 'Scope & Risks', icon: Layers },
            { id: 'actions', label: 'Questions', icon: CheckSquare },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                mobileTab === id
                  ? 'bg-[#1E293B] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Three-Column Desktop Command-Center Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_350px] xl:grid-cols-[285px_minmax(0,1fr)_375px]">
        {/* Left Rail */}
        <div className={`${mobileTab === 'projects' ? 'block' : 'hidden'} lg:block min-h-0`}>
          <LeftRail
            projects={projects}
            activeProjectId={activeProject?.id}
            activeTelemetry={activeProject?.telemetry}
            pipelineStatus={pipelineStatus}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectProject={selectProject}
            onNewProject={() => setModalState({ mode: 'create' })}
            onDeleteProject={handleDeleteProject}
            loadingProjects={loadingProjects}
          />
        </div>

        {/* Center Pane */}
        <div className={`${mobileTab === 'matrix' ? 'block' : 'hidden'} lg:block min-h-0`}>
          {activeProject ? (
            <CenterPane
              project={activeProject}
              onOverrideRequirement={handleOverrideRequirement}
              onSaveBrief={handleSaveBrief}
              onOpenReanalyze={() => setModalState({ mode: 'reanalyze' })}
              savingOverride={savingOverride}
              savingBrief={savingBrief}
            />
          ) : (
            emptyState
          )}
        </div>

        {/* Right Pane */}
        <div className={`${mobileTab === 'actions' ? 'block' : 'hidden'} lg:block min-h-0`}>
          {activeProject ? (
            <RightPane
              project={activeProject}
              onToggleDeliverable={handleToggleDeliverable}
              onAddDeliverable={handleAddDeliverable}
              onExport={handleExport}
              exportingFormat={exportingFormat}
            />
          ) : (
            <aside className="hidden lg:flex flex-col h-full bg-[#0F172A] border-l border-[#1E293B] items-center justify-center p-6 text-center">
              <div className="rounded-xl border border-dashed border-[#1E293B] bg-[#0B1220]/50 p-5 space-y-2 max-w-xs">
                <CheckSquare className="h-5 w-5 text-slate-500 mx-auto" />
                <p className="text-xs font-medium text-slate-300">
                  Clarification &amp; Deliverables
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Select or analyze a project to see prioritized clarification questions,
                  deliverables checklist, and PDF/Markdown exports.
                </p>
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* Create / Re-Analyze Modal */}
      {modalState && (
        <NewProjectModal
          mode={modalState.mode}
          initialTitle={modalState.mode === 'reanalyze' ? activeProject?.title || '' : ''}
          initialClient={
            modalState.mode === 'reanalyze' ? activeProject?.client_name || '' : ''
          }
          initialRequest={
            modalState.mode === 'reanalyze' ? activeProject?.raw_request || '' : ''
          }
          onClose={() => setModalState(null)}
          onSubmit={handleCreateOrReanalyze}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium shadow-xl ${
            toast.type === 'err'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-100'
              : 'bg-[#0F172A]/95 border-sky-500/40 text-slate-100'
          }`}
        >
          {toast.type === 'err' && <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />}
          {toast.message}
        </div>
      )}
    </div>
  )
}
