import { useState } from 'react'
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  FileCode2,
  FileDown,
  MessageSquareQuote,
  Plus,
} from 'lucide-react'
import { PRIORITY_META, STATUS_META } from '../lib/constants'
import { copyToClipboard } from '../lib/utils'

export default function RightPane({
  project,
  onToggleDeliverable,
  onAddDeliverable,
  onExport,
  exportingFormat,
}) {
  const [copiedId, setCopiedId] = useState(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [addingDel, setAddingDel] = useState(false)

  const questions = project.clarification_questions || []
  const deliverables = project.deliverables || []
  const completedCount = deliverables.filter((d) => d.completed).length
  const progressPct =
    deliverables.length > 0 ? Math.round((completedCount / deliverables.length) * 100) : 0

  const handleCopyOne = async (q) => {
    const ok = await copyToClipboard(q.question)
    if (ok) {
      setCopiedId(q.id)
      setTimeout(() => setCopiedId(null), 1600)
    }
  }

  const handleCopyAll = async () => {
    if (questions.length === 0) return
    const text = [
      `Hi team, before finalizing scope for "${project.title}", could you clarify these quick points?`,
      '',
      ...questions.map(
        (q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
      ),
    ].join('\n')
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1800)
    }
  }

  const handleAddDeliverable = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    setAddingDel(true)
    try {
      await onAddDeliverable({
        title: newTitle.trim(),
        category: 'Custom',
        description: 'Added manually during brief review.',
      })
      setNewTitle('')
    } finally {
      setAddingDel(false)
    }
  }

  return (
    <aside className="flex flex-col h-full bg-[#0F172A] border-l border-[#1E293B] min-h-0">
      <div className="flex-1 overflow-y-auto p-4 space-y-5 min-h-0">
        {/* Clarification Questions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <MessageSquareQuote className="h-4 w-4 text-amber-400" />
              Clarification Questions
            </h2>
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={questions.length === 0}
              className="br-btn-secondary py-1 px-2 text-[10.5px]"
            >
              {copiedAll ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  Copied All
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy All
                </>
              )}
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="br-card p-3.5 text-xs text-slate-400">
              No open clarification questions flagged.
            </div>
          ) : (
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const prio = PRIORITY_META[q.priority] || PRIORITY_META.medium
                const isCopied = copiedId === q.id
                return (
                  <div key={q.id} className="br-card p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[10px] text-slate-500">
                          Q{idx + 1}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${prio.badge}`}
                        >
                          {prio.label}
                        </span>
                        {q.related_field && (
                          <span className="text-[10px] text-slate-500 truncate">
                            {q.related_field}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyOne(q)}
                        className="shrink-0 inline-flex items-center gap-1 rounded border border-[#1E293B] bg-[#0B1220] hover:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 transition-colors"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-2.5 w-2.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[12px] text-slate-100 leading-snug">{q.question}</p>
                    <p className="text-[10.5px] text-slate-400 leading-snug">{q.rationale}</p>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Deliverables Checklist */}
        <section className="space-y-3 pt-1 border-t border-[#1E293B]">
          <div className="flex items-center justify-between gap-2 pt-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-emerald-400" />
              Deliverables Checklist
            </h2>
            <span className="font-mono text-[11px] text-slate-300">
              {completedCount}/{deliverables.length} ({progressPct}%)
            </span>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full rounded-full bg-[#0B1220] border border-[#1E293B] overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="space-y-2">
            {deliverables.map((d) => {
              const hint = STATUS_META[d.status_hint]
              return (
                <label
                  key={d.id}
                  className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors ${
                    d.completed
                      ? 'bg-emerald-500/5 border-emerald-500/25'
                      : 'bg-[#111827] border-[#1E293B] hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={!!d.completed}
                    onChange={(e) => onToggleDeliverable(d.id, e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-600 bg-[#0B1220] text-emerald-500 focus:ring-emerald-500/40 accent-emerald-400"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[12px] font-medium leading-snug ${
                          d.completed ? 'line-through text-slate-400' : 'text-slate-100'
                        }`}
                      >
                        {d.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-slate-500">{d.category}</span>
                      {hint && (
                        <span className={`${hint.text} opacity-80`}>· {hint.label}</span>
                      )}
                    </div>
                    {d.description && (
                      <p className="text-[10.5px] text-slate-500 leading-snug">
                        {d.description}
                      </p>
                    )}
                  </div>
                </label>
              )
            })}
          </div>

          <form onSubmit={handleAddDeliverable} className="flex gap-1.5 pt-1">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add deliverable item…"
              className="br-input py-1.5 text-xs flex-1"
            />
            <button
              type="submit"
              disabled={addingDel || !newTitle.trim()}
              className="br-btn-secondary py-1.5 px-2.5 shrink-0"
              aria-label="Add deliverable"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      </div>

      {/* Export Footer */}
      <div className="p-4 border-t border-[#1E293B] bg-[#0B1220]/70 space-y-2">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          <Download className="h-3.5 w-3.5 text-sky-400" />
          Export Brief (incl. open questions)
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!!exportingFormat}
            onClick={() => onExport('pdf')}
            className="br-btn-primary py-2 text-xs"
          >
            <FileDown className="h-3.5 w-3.5" />
            {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
          </button>
          <button
            type="button"
            disabled={!!exportingFormat}
            onClick={() => onExport('markdown')}
            className="br-btn-secondary py-2 text-xs"
          >
            <FileCode2 className="h-3.5 w-3.5 text-sky-400" />
            {exportingFormat === 'markdown' ? 'Exporting…' : 'Markdown'}
          </button>
        </div>
      </div>
    </aside>
  )
}
