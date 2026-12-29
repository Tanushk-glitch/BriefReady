import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react'
import LeftRail from './components/LeftRail'
import TopCommandBar from './components/TopCommandBar'
import KpiStrip from './components/KpiStrip'
import SourceTraceView from './components/SourceTraceView'
import RiskAlertCards from './components/RiskAlertCards'
import RightIntelligenceSuite from './components/RightIntelligenceSuite'
import NewProjectModal from './components/NewProjectModal'
import AuthGate from './components/AuthGate'
import BrandLogo from './components/BrandLogo'
import { useAuthBridge } from './hooks/useAuthContext'
import { createApiClient } from './lib/api'
import { SAMPLE_REQUESTS } from './lib/constants'
import { copyToClipboard } from './lib/utils'

export default function App() {
  const { isLoaded, isSignedIn, getToken, devUser, user, clerkEnabled } = useAuthBridge()
  const api = useMemo(() => createApiClient({ getToken, devUser }), [getToken, devUser])

  const [projects, setProjects] = useState([])
  const [activeProject, setActiveProject] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [savingOverride, setSavingOverride] = useState(false)
  const [savingBrief, setSavingBrief] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [modalState, setModalState] = useState(null) // null | { mode: 'create' | 'reanalyze' }
  const [activeTab, setActiveTab] = useState('requirements') // 'requirements' | 'questions' | 'brief'
  const [activeReqId, setActiveReqId] = useState(null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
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
        setActiveReqId(null)
        setMobileSidebarOpen(false)
      } catch (err) {
        showToast(err.message || 'Could not open project', 'err')
      }
    },
    [api, showToast]
  )

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    setActiveProject(null)
    loadProjects('').then((list) => {
      if (list.length > 0) {
        selectProject(list[0].id)
      }
    })
  }, [isLoaded, isSignedIn, user?.id])

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    const timer = setTimeout(() => {
      loadProjects(searchQuery)
    }, 220)
    return () => clearTimeout(timer)
  }, [searchQuery])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0C0B0E] flex items-center justify-center text-[#9E99A8] text-xs">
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
      setActiveTab('requirements')
      await loadProjects(searchQuery)
      showToast(`Re-analyzed and saved as v${updated.current_version}`)
      return
    }
    const created = await api.createProject(payload)
    setActiveProject(created)
    setActiveTab('requirements')
    await loadProjects(searchQuery)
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
      setActiveTab('requirements')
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
          ? `Overridden to ${payload.manual_override} (AI status preserved)`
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

  const handleShare = async () => {
    if (!activeProject) return false
    const qs = activeProject.clarification_questions || []
    const summary = [
      `${activeProject.title} — BriefReady (${activeProject.completeness?.score_pct ?? 0}% Readiness)`,
      `Confirmed: ${activeProject.completeness?.confirmed_count ?? 0} | Unclear: ${activeProject.completeness?.unclear_count ?? 0} | Missing: ${activeProject.completeness?.missing_count ?? 0}`,
      '',
      ...(qs.length > 0
        ? [
            'Open Clarification Questions:',
            ...qs.map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`),
          ]
        : ['No open clarification questions.']),
    ].join('\n')
    const ok = await copyToClipboard(summary)
    if (ok) {
      showToast('Copied client brief summary to clipboard')
    }
    return ok
  }

  const handleSelectReqFromTrace = (reqId) => {
    setActiveTab('requirements')
    setActiveReqId(reqId)
    setTimeout(() => {
      const el = document.getElementById(`req-card-${reqId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 60)
  }

  const emptyState = (
    <div className="flex-1 overflow-y-auto flex items-center justify-center p-6 bg-[#0C0B0E]">
      <div className="max-w-xl w-full rounded-lg border border-[#24212C] bg-[#131217] p-8 space-y-6">
        <BrandLogo />
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F3EF]">
            Turn one messy client request into an evidence-backed brief.
          </h1>
          <p className="text-xs text-[#9E99A8] leading-relaxed">
            Paste an email, RFP note, or Slack message. BriefReady maps every requirement
            verbatim to the client&apos;s words, flags vague terms and contradictions, generates
            prioritized clarification questions, and exports a clean client brief.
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

        <div className="space-y-2 pt-3 border-t border-[#24212C]">
          <p className="text-[10.5px] font-medium uppercase tracking-wider text-[#6B6678]">
            Or launch a live demo brief
          </p>
          <div className="rounded-md border border-[#24212C] bg-[#0C0B0E] divide-y divide-[#24212C]">
            {SAMPLE_REQUESTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleQuickSampleCreate(sample)}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#1A1821] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#F5F3EF] truncate">
                    {sample.title}
                  </div>
                  <div className="text-[10.5px] text-[#9E99A8]">{sample.label}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#E07A5F] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="h-screen w-full flex bg-[#0C0B0E] text-[#F5F3EF] overflow-hidden">
      {/* Desktop Left Slim Navigation Rail (200px fixed) */}
      <div className="hidden lg:block shrink-0 h-full">
        <LeftRail
          projects={projects}
          activeProjectId={activeProject?.id}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectProject={selectProject}
          onNewProject={() => setModalState({ mode: 'create' })}
          onDeleteProject={handleDeleteProject}
          loadingProjects={loadingProjects}
        />
      </div>

      {/* Mobile / Tablet Collapsible Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <LeftRail
              projects={projects}
              activeProjectId={activeProject?.id}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSelectProject={selectProject}
              onNewProject={() => {
                setMobileSidebarOpen(false)
                setModalState({ mode: 'create' })
              }}
              onDeleteProject={handleDeleteProject}
              loadingProjects={loadingProjects}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <TopCommandBar
          project={activeProject}
          activeTab={activeTab}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
          onShare={handleShare}
          onExportPdf={() => handleExport('pdf')}
          exportingFormat={exportingFormat}
        />

        {!activeProject ? (
          emptyState
        ) : (
          <main className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden flex flex-col p-4 lg:p-5 gap-4">
            {/* Top KPI Strip (4 equal-width hairline stat cards) */}
            <KpiStrip completeness={activeProject.completeness} />

            {/* Main 2-Zone Asymmetric Workspace (42% / 58% split) */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[42%_minmax(0,1fr)] gap-4">
              {/* LEFT ZONE (42%): Source Client Request & Scope Risks */}
              <div className="min-h-0 lg:overflow-y-auto space-y-4 pr-0 lg:pr-0.5">
                <SourceTraceView
                  rawRequest={activeProject.raw_request}
                  requirements={activeProject.requirements}
                  vagueTerms={activeProject.vague_terms}
                  activeReqId={activeReqId}
                  onSelectReq={handleSelectReqFromTrace}
                  onOpenReanalyze={() => setModalState({ mode: 'reanalyze' })}
                />

                <RiskAlertCards risks={activeProject.risks} />
              </div>

              {/* RIGHT ZONE (58%): Tabbed Intelligence & Action Suite */}
              <div className="min-h-0 flex flex-col">
                <RightIntelligenceSuite
                  project={activeProject}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  activeReqId={activeReqId}
                  onSelectReq={setActiveReqId}
                  onOverrideRequirement={handleOverrideRequirement}
                  onSaveBrief={handleSaveBrief}
                  onToggleDeliverable={handleToggleDeliverable}
                  onAddDeliverable={handleAddDeliverable}
                  onExport={handleExport}
                  onShare={handleShare}
                  savingOverride={savingOverride}
                  savingBrief={savingBrief}
                  exportingFormat={exportingFormat}
                />
              </div>
            </div>
          </main>
        )}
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
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium ${
            toast.type === 'err'
              ? 'bg-[#131217] border-[#F43F5E]/50 text-[#F43F5E]'
              : 'bg-[#131217] border-[#E07A5F]/45 text-[#F5F3EF]'
          }`}
        >
          {toast.type === 'err' && <AlertTriangle className="h-3.5 w-3.5 text-[#F43F5E]" />}
          {toast.message}
        </div>
      )}
    </div>
  )
}
