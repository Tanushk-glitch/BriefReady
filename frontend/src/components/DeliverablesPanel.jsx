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
    <div className="space-y-5">
      <div className="br-card rounded-3xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#302B46]">Deliverables checklist</h2>
            <p className="text-sm text-[#777087]">
              Track tangible outputs derived from your project requirements.
            </p>
          </div>
          <span className="rounded-full bg-[#EEF8F3] border border-[#B6E0CC] px-3 py-1 text-xs font-bold tabular-nums text-[#1E5640]">
            {completed} / {deliverables.length} completed ({pct}%)
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-[#F4EFFC] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8DD1B3] to-[#CDEBDD] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {!readOnly && (
        <form onSubmit={handleAdd} className="br-card rounded-3xl p-4 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a custom deliverable (e.g., API documentation)…"
            className="br-input flex-1"
          />
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Category"
            className="br-input sm:w-36"
          />
          <button
            type="submit"
            disabled={adding || !newTitle.trim()}
            className="br-btn-primary shrink-0"
          >
            <Plus className="h-4 w-4 text-[#F4BBD0]" />
            Add item
          </button>
        </form>
      )}

      {deliverables.length === 0 ? (
        <div className="br-card rounded-3xl p-8 text-center text-sm text-[#777087]">
          No deliverables yet. Add one above to start tracking progress.
        </div>
      ) : (
        <div className="br-card rounded-3xl divide-y divide-[#EAE4F2]">
          {deliverables.map((del) => {
            const hint = STATUS_META[del.status_hint] || STATUS_META.unclear
            const isEditing = editingId === del.id

            if (isEditing && !readOnly) {
              return (
                <div key={del.id} className="p-4 space-y-2.5 bg-[#F4EFFC]/60 first:rounded-t-3xl last:rounded-b-3xl">
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                      className="br-input sm:col-span-2 text-sm py-2"
                    />
                    <input
                      type="text"
                      value={editDraft.category}
                      onChange={(e) => setEditDraft((d) => ({ ...d, category: e.target.value }))}
                      className="br-input text-sm py-2"
                    />
                  </div>
                  <input
                    type="text"
                    value={editDraft.description}
                    onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                    placeholder="Description"
                    className="br-input text-sm py-2"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveEdit(del.id)}
                      className="br-btn-primary py-1.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5 text-[#CDEBDD]" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="br-btn-secondary py-1.5 text-xs"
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
                className="p-4 flex items-start justify-between gap-3 hover:bg-[#FAF8FC] transition-colors first:rounded-t-3xl last:rounded-b-3xl"
              >
                <label className={`flex items-start gap-3 min-w-0 flex-1 ${readOnly ? 'cursor-default' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    checked={del.completed}
                    disabled={readOnly}
                    onChange={(e) => onToggle(del.id, e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[#B6E0CC] accent-[#348A67]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          del.completed ? 'line-through text-[#9B93AD]' : 'text-[#302B46]'
                        }`}
                      >
                        {del.title}
                      </span>
                      <span className="rounded-full border border-[#C4D8F6] bg-[#EFF5FD] px-2 py-0.5 text-xs font-medium text-[#254A7C]">
                        {del.category}
                      </span>
                      <span className={`h-2 w-2 rounded-full ${hint.dot}`} title={`Status hint: ${hint.short}`} />
                    </div>
                    {del.description && (
                      <p className="text-xs sm:text-sm text-[#5A536C] leading-relaxed">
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
                      className="p-1.5 rounded-full text-[#777087] hover:text-[#4A317A] hover:bg-[#F4EFFC] transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(del.id)}
                      aria-label={`Delete ${del.title}`}
                      className="p-1.5 rounded-full text-[#777087] hover:text-[#7D2949] hover:bg-[#FDF0F5] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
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
