import { useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { STATUS_META } from '../lib/constants'

export default function DeliverablesPanel({
  deliverables = [],
  onToggle,
  onAdd,
  onUpdate,
  onDelete,
  readOnly = false,
}) {
  const [newTitle, setNewTitle] = useState('')
  const [newCategory, setNewCategory] = useState('Custom')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editDraft, setEditDraft] = useState({ title: '', category: '', description: '' })

  const completed = deliverables.filter((d) => d.completed).length
  const pct = deliverables.length > 0 ? Math.round((completed / deliverables.length) * 100) : 0

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    setAdding(true)
    try {
      await onAdd({
        title: newTitle.trim(),
        category: newCategory.trim() || 'Custom',
        description: 'Added during brief review.',
      })
      setNewTitle('')
    } finally {
      setAdding(false)
    }
  }

  const startEdit = (del) => {
    setEditingId(del.id)
    setEditDraft({ title: del.title, category: del.category, description: del.description })
  }

  const saveEdit = async (id) => {
    if (!editDraft.title.trim()) return
    await onUpdate(id, {
      title: editDraft.title.trim(),
      category: editDraft.category.trim() || 'Custom',
      description: editDraft.description.trim(),
    })
    setEditingId(null)
  }

  return (
    <div className="space-y-4">
      <div className="br-glass p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#F9F9F9]">Deliverables checklist</h2>
            <p className="text-xs text-[#A7A7A7]">
              Track tangible outputs derived from your project requirements.
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
            {completed}/{deliverables.length} ({pct}%)
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C10801] via-[#E85002] to-[#D9C3AB] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {!readOnly && (
        <form onSubmit={handleAdd} className="br-glass p-3.5 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a custom deliverable (e.g., API documentation)…"
            className="br-input flex-1 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Category"
            className="br-input sm:w-36 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            disabled={adding || !newTitle.trim()}
            className="br-btn-primary shrink-0 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add item
          </button>
        </form>
      )}

      {deliverables.length === 0 ? (
        <div className="br-glass p-6 text-center text-xs sm:text-sm text-[#A7A7A7]">
          No deliverables yet. Add one above to start tracking progress.
        </div>
      ) : (
        <div className="br-glass divide-y divide-[#333333]">
          {deliverables.map((del) => {
            const hint = STATUS_META[del.status_hint] || STATUS_META.unclear
            const isEditing = editingId === del.id

            if (isEditing && !readOnly) {
              return (
                <div key={del.id} className="p-4 space-y-2 bg-white/[0.03]">
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                      className="br-input sm:col-span-2 text-xs sm:text-sm py-1.5"
                    />
                    <input
                      type="text"
                      value={editDraft.category}
                      onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value }))}
                      className="br-input text-xs sm:text-sm py-1.5"
                    />
                  </div>
                  <input
                    type="text"
                    value={editDraft.description}
                    onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                    placeholder="Description"
                    className="br-input text-xs sm:text-sm py-1.5"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(del.id)}
                      className="br-btn-primary py-1 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="br-btn-secondary py-1 text-xs"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                </div>
              )
            }

            return (
              <div
                key={del.id}
                className="p-3.5 flex items-start justify-between gap-3 hover:bg-white/[0.03] transition-colors"
              >
                <label className={`flex items-start gap-3 min-w-0 flex-1 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    checked={del.completed}
                    disabled={readOnly}
                    onChange={(e) => onToggle(del.id, e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#333333] bg-black accent-[#E85002]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs sm:text-sm font-semibold ${
                          del.completed ? 'line-through text-[#646464]' : 'text-[#F9F9F9]'
                        }`}
                      >
                        {del.title}
                      </span>
                      <span className="rounded-md border border-[#333333] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#A7A7A7]">
                        {del.category}
                      </span>
                      <span className={`h-2 w-2 rounded-full ${hint.dot}`} title={`Status hint: ${hint.short}`} />
                    </div>
                    {del.description && (
                      <p className="text-xs text-[#A7A7A7] leading-relaxed">
                        {del.description}
                      </p>
                    )}
                  </div>
                </label>

                {!readOnly && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(del)}
                      aria-label={`Edit ${del.title}`}
                      className="p-1.5 rounded-lg text-[#646464] hover:text-[#F9F9F9] hover:bg-white/[0.06] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(del.id)}
                      aria-label={`Delete ${del.title}`}
                      className="p-1.5 rounded-lg text-[#646464] hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
