import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, History, Save } from 'lucide-react'
import { formatDateTime } from '../lib/utils'

const FIELDS = [
  { key: 'title', label: 'Brief Title', multiline: false },
  { key: 'executive_summary', label: 'Executive Summary', multiline: true },
  { key: 'target_audience', label: 'Target Audience & Roles', multiline: true },
  { key: 'timeline_summary', label: 'Timeline & Milestones', multiline: true },
  { key: 'budget_summary', label: 'Budget & Engagement Model', multiline: true },
  { key: 'technical_notes', label: 'Technical & Integration Notes', multiline: true },
  { key: 'constraints_and_assumptions', label: 'Constraints & Assumptions', multiline: true },
  { key: 'out_of_scope', label: 'Out of Scope / Deferred', multiline: true },
]

export default function EditableBriefPanel({ project, onSaveBrief, saving }) {
  const [draft, setDraft] = useState(project.brief)
  const [clientName, setClientName] = useState(project.client_name || '')
  const [changeSummary, setChangeSummary] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setDraft(project.brief)
    setClientName(project.client_name || '')
    setDirty(false)
  }, [project.id, project.current_version])

  const handleFieldChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    await onSaveBrief({
      title: draft.title,
      client_name: clientName,
      brief: draft,
      change_summary: changeSummary.trim() || 'Edited project brief details',
      save_version: true,
    })
    setChangeSummary('')
    setDirty(false)
  }

  return (
    <section className="br-panel p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Editable Project Brief
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Version <span className="font-mono text-slate-300">v{project.current_version}</span> ·
            Saved to workspace history on each update
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory((s) => !s)}
          className="br-btn-secondary py-1.5 text-[11px]"
        >
          <History className="h-3.5 w-3.5 text-sky-400" />
          History ({project.versions?.length || 1})
          {showHistory ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {showHistory && project.versions && project.versions.length > 0 && (
        <div className="rounded-lg bg-[#0B1220] border border-[#1E293B] divide-y divide-[#1E293B] max-h-48 overflow-y-auto">
          {project.versions.map((ver) => (
            <div key={ver.version} className="px-3 py-2 flex items-start justify-between gap-3 text-[11px]">
              <div className="min-w-0">
                <div className="font-medium text-slate-200">
                  <span className="font-mono text-sky-300 mr-1.5">v{ver.version}</span>
                  {ver.change_summary}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {ver.saved_by} · {formatDateTime(ver.saved_at)}
                </div>
              </div>
              <div className="shrink-0 font-mono text-[10px] text-slate-400">
                <span className="text-emerald-400">{ver.confirmed_count}C</span>{' '}
                <span className="text-amber-400">{ver.unclear_count}U</span>{' '}
                <span className="text-rose-400">{ver.missing_count}M</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Client Name
          </label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => {
              setClientName(e.target.value)
              setDirty(true)
            }}
            placeholder="e.g., Northstar Ops"
            className="br-input py-1.5 text-xs"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div
              key={field.key}
              className={field.key === 'executive_summary' || field.key === 'title' ? 'sm:col-span-2' : ''}
            >
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                {field.label}
              </label>
              {field.multiline ? (
                <textarea
                  rows={2}
                  value={draft?.[field.key] || ''}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  className="br-input py-1.5 text-xs leading-relaxed resize-y"
                />
              ) : (
                <input
                  type="text"
                  value={draft?.[field.key] || ''}
                  onChange={(e) => handleFieldChange(field.key, e.target.value)}
                  className="br-input py-1.5 text-xs"
                />
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1E293B]">
          <input
            type="text"
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="Version note (e.g., Locked budget after discovery call)…"
            className="br-input py-1.5 text-xs flex-1 min-w-[180px]"
          />
          <button
            type="submit"
            disabled={saving || !dirty}
            className="br-btn-primary py-2 px-4 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : `Save v${project.current_version + 1}`}
          </button>
        </div>
      </form>
    </section>
  )
}
