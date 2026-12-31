import { useState } from 'react'
import { Check, CheckCircle2, Copy, HelpCircle, MessageSquare } from 'lucide-react'
import { PRIORITY_META } from '../lib/constants'
import { copyToClipboard } from '../lib/utils'

export default function ClarificationPanel({
  project,
  onSaveAnswer,
  readOnly = false,
}) {
  const [filter, setFilter] = useState('all')
  const [copiedId, setCopiedId] = useState(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [savingId, setSavingId] = useState(null)

  const questions = project.clarification_questions || []
  const answeredCount = questions.filter((q) => q.answered).length
  const visible = questions.filter((q) => {
    if (filter === 'pending') return !q.answered
    if (filter === 'answered') return q.answered
    return true
  })

  const handleCopyOne = async (q) => {
    const ok = await copyToClipboard(q.question)
    if (ok) {
      setCopiedId(q.id)
      setTimeout(() => setCopiedId(null), 1600)
    }
  }

  const handleCopyAll = async () => {
    const pending = questions.filter((q) => !q.answered)
    const target = pending.length > 0 ? pending : questions
    if (target.length === 0) return
    const text = [
      `Hi team, before confirming scope for "${project.title}", could you clarify these points?`,
      '',
      ...target.map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`),
    ].join('\n')
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1800)
    }
  }

  const handleSaveNote = async (q, nextAnswered) => {
    setSavingId(q.id)
    try {
      await onSaveAnswer(q.id, {
        answered: nextAnswered,
        answer_note: editingId === q.id ? noteDraft : q.answer_note || '',
      })
      setEditingId(null)
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="br-glass p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-[#F9F9F9]">
            Questions to ask your client
          </h2>
          <p className="text-xs text-[#A7A7A7]">
            <span className="font-mono text-[#D9C3AB]">{answeredCount}/{questions.length}</span> answered. Copy pending questions to email or chat, then log client replies below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          disabled={questions.length === 0}
          className="br-btn-accent shrink-0 text-xs"
        >
          {copiedAll ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedAll ? 'Copied questions' : 'Copy questions for client'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'all', label: `All (${questions.length})` },
          { id: 'pending', label: `Pending (${questions.length - answeredCount})` },
          { id: 'answered', label: `Answered (${answeredCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`rounded-xl border px-3 py-1 text-xs font-semibold transition-colors ${
              filter === pill.id
                ? 'border-[#E85002] bg-[#E85002] text-[#F9F9F9]'
                : 'border-[#333333] bg-white/[0.04] text-[#A7A7A7] hover:bg-white/[0.08] hover:text-[#F9F9F9]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="br-glass p-6 text-center text-xs sm:text-sm text-[#A7A7A7]">
          No clarification questions match this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((q, idx) => {
            const prio = PRIORITY_META[q.priority] || PRIORITY_META.medium
            const isEditing = editingId === q.id
            return (
              <article
                key={q.id}
                className={`br-glass p-4 space-y-2.5 ${
                  q.answered ? 'border-emerald-500/30 bg-emerald-500/[0.04]' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-white/[0.06] border border-[#333333] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#D9C3AB]">
                      Q{idx + 1}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${prio.badge}`}>
                      {prio.label} priority
                    </span>
                    {q.related_field && (
                      <span className="rounded-md border border-[#333333] bg-black/40 px-2 py-0.5 font-mono text-[11px] text-[#A7A7A7]">
                        {q.related_field}
                      </span>
                    )}
                    {q.answered && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Answered
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyOne(q)}
                    className="br-btn-secondary py-1 px-2.5 text-xs"
                  >
                    {copiedId === q.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <p className="text-sm font-semibold text-[#F9F9F9] leading-snug">
                  {q.question}
                </p>

                {q.rationale && (
                  <p className="text-xs text-[#A7A7A7] flex items-start gap-2">
                    <HelpCircle className="h-3.5 w-3.5 text-[#646464] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#F9F9F9]">Why it matters:</strong> {q.rationale}
                    </span>
                  </p>
                )}

                {q.answer_note && !isEditing && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs sm:text-sm text-emerald-200">
                    <span className="font-bold">Client answer: </span>
                    {q.answer_note}
                  </div>
                )}

                {!readOnly && (
                  isEditing ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Record the client's answer here…"
                        className="br-input text-xs sm:text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={savingId === q.id}
                          onClick={() => handleSaveNote(q, true)}
                          className="br-btn-primary py-1 text-xs"
                        >
                          Save &amp; mark answered
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="br-btn-secondary py-1 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(q.id)
                          setNoteDraft(q.answer_note || '')
                        }}
                        className="br-btn-secondary py-1 px-2.5 text-xs"
                      >
                        <MessageSquare className="h-3 w-3 text-[#E85002]" />
                        {q.answer_note ? 'Edit answer' : 'Log client answer'}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === q.id}
                        onClick={() => handleSaveNote(q, !q.answered)}
                        className="text-xs font-semibold text-[#D9C3AB] hover:text-[#E85002] px-2 py-1 transition-colors"
                      >
                        {q.answered ? 'Reopen question' : 'Mark as answered'}
                      </button>
                    </div>
                  )
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
