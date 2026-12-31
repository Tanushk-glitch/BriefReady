import { useEffect, useState } from 'react'
import { FileCode2, FileDown, Save } from 'lucide-react'

const BRIEF_SECTIONS = [
  { key: 'title', label: 'Project brief title', multiline: false, span2: true },
  { key: 'executive_summary', label: 'Project overview', multiline: true, span2: true, rows: 3 },
  { key: 'objectives', label: 'Objectives', multiline: true, span2: false, rows: 2 },
  { key: 'scope_summary', label: 'Confirmed scope', multiline: true, span2: false, rows: 2 },
  { key: 'target_audience', label: 'Target audience & user roles', multiline: true, span2: false, rows: 2 },
  { key: 'timeline_summary', label: 'Timeline & deadlines', multiline: true, span2: false, rows: 2 },
  { key: 'budget_summary', label: 'Budget & engagement model', multiline: true, span2: false, rows: 2 },
  { key: 'technical_notes', label: 'Technical & integration notes', multiline: true, span2: false, rows: 2 },
  { key: 'responsibilities', label: 'Responsibilities (who provides what)', multiline: true, span2: false, rows: 2 },
  { key: 'dependencies', label: 'Dependencies & prerequisites', multiline: true, span2: false, rows: 2 },
  { key: 'constraints_and_assumptions', label: 'Constraints & items needing confirmation', multiline: true, span2: false, rows: 2 },
  { key: 'out_of_scope', label: 'Out of scope / deferred to later phases', multiline: true, span2: false, rows: 2 },
]

function isTbc(val) {
  return !val || /to be confirmed/i.test(val)
}

export default function EditableBriefPanel({
  project,
  onSaveBrief,
  onExport,
  saving,
  exportingFormat,
  readOnly = false,
}) {
  const [draft, setDraft] = useState(project.brief)
  const [clientName, setClientName] = useState(project.client_name || '')
  const [changeSummary, setChangeSummary] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setDraft(project.brief)
    setClientName(project.client_name || '')
    setDirty(false)
  }, [project.id, project.current_version])

  const handleChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    await onSaveBrief({
      title: draft.title,
      client_name: clientName,
      brief: draft,
      change_summary: changeSummary.trim() || 'Updated structured project brief',
      save_version: true,
    })
    setChangeSummary('')
    setDirty(false)
  }

  const missingReqs = (project.requirements || []).filter(
    (r) => (r.manual_override || r.ai_status) === 'missing'
  )

  return (
    <div className="space-y-4">
      <div className="br-glass p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-[#F9F9F9]">Structured project brief</h2>
          <p className="text-xs text-[#A7A7A7]">
            Version <span className="font-mono font-semibold text-[#D9C3AB]">v{project.current_version}</span> ·
            Fields needing client input remain flagged &ldquo;To be confirmed.&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!!exportingFormat}
            onClick={() => onExport('markdown')}
            className="br-btn-secondary py-1.5 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5 text-[#D9C3AB]" />
            {exportingFormat === 'markdown' ? 'Exporting…' : 'Export Markdown'}
          </button>
          <button
            type="button"
            disabled={!!exportingFormat}
            onClick={() => onExport('pdf')}
            className="br-btn-primary py-1.5 text-xs"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
          </button>
        </div>
      </div>

      {missingReqs.length > 0 && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-200">
            Items still requiring confirmation ({missingReqs.length})
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-xs text-rose-200/90">
            {missingReqs.map((r) => (
              <li key={r.id}>
                <strong className="text-[#F9F9F9]">{r.title}</strong> — To be confirmed
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSave} className="br-glass p-5 space-y-4">
        <div className="max-w-md space-y-1.5">
          <label htmlFor="brief-client" className="block text-xs font-semibold text-[#A7A7A7]">
            Client name
          </label>
          <input
            id="brief-client"
            type="text"
            disabled={readOnly}
            value={clientName}
            onChange={(e) => {
              setClientName(e.target.value)
              setDirty(true)
            }}
            placeholder="e.g., Northstar Ops"
            className="br-input"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {BRIEF_SECTIONS.map((field) => {
            const val = draft?.[field.key] || ''
            const tbc = field.key !== 'title' && field.key !== 'executive_summary' && isTbc(val)
            return (
              <div key={field.key} className={field.span2 ? 'sm:col-span-2 space-y-1.5' : 'space-y-1.5'}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`brief-${field.key}`} className="text-xs font-semibold text-[#A7A7A7]">
                    {field.label}
                  </label>
                  {tbc && (
                    <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                      To be confirmed
                    </span>
                  )}
                </div>
                {field.multiline ? (
                  <textarea
                    id={`brief-${field.key}`}
                    rows={field.rows || 2}
                    disabled={readOnly}
                    value={val}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className={`br-input leading-relaxed resize-y ${
                      tbc ? 'border-amber-500/30 bg-amber-500/[0.04]' : ''
                    }`}
                  />
                ) : (
                  <input
                    id={`brief-${field.key}`}
                    type="text"
                    disabled={readOnly}
                    value={val}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    className="br-input"
                  />
                )}
              </div>
            )
          })}
        </div>

        {!readOnly && (
          <div className="pt-4 border-t border-[#333333] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="Optional note for history (e.g., Locked budget after client call)"
              className="br-input flex-1"
            />
            <button type="submit" disabled={saving || !dirty} className="br-btn-accent shrink-0 text-xs">
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : `Save version v${project.current_version + 1}`}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
