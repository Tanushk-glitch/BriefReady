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
    <div className="space-y-5">
      <div className="br-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[#302B46]">
            Questions to ask your client
          </h2>
          <p className="text-sm text-[#777087]">
            {answeredCount} of {questions.length} answered. Copy pending questions to email or chat, then log client replies below.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          disabled={questions.length === 0}
          className="br-btn-accent shrink-0"
        >
          {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copiedAll ? 'Copied questions' : 'Copy questions for client'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${questions.length})` },
          { id: 'pending', label: `Pending (${questions.length - answeredCount})` },
          { id: 'answered', label: `Answered (${answeredCount})` },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filter === pill.id
                ? 'border-[#302B46] bg-[#302B46] text-white'
                : 'border-[#EAE4F2] bg-white/90 text-[#777087] hover:bg-[#FDF0F5] hover:text-[#302B46]'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="br-card rounded-3xl p-8 text-center text-sm text-[#777087]">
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
                className={`br-card rounded-3xl p-5 space-y-3 ${
                  q.answered ? 'border-[#B6E0CC] bg-[#EEF8F3]/60' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F4EFFC] border border-[#DCCCF5] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#4A317A]">
                      Q{idx + 1}
                    </span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${prio.badge}`}>
                      {prio.label} priority
                    </span>
                    {q.related_field && (
                      <span className="rounded-full border border-[#EAE4F2] bg-white px-2.5 py-0.5 text-xs text-[#5A536C]">
                        {q.related_field}
                      </span>
                    )}
                    {q.answered && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#B6E0CC] bg-[#EEF8F3] px-2.5 py-0.5 text-xs font-semibold text-[#1E5640]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#348A67]" />
                        Answered
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyOne(q)}
                    className="br-btn-secondary py-1 px-3 text-xs"
                  >
                    {copiedId === q.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#348A67]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[15px] font-semibold text-[#302B46] leading-snug">
                  {q.question}
                </p>

                {q.rationale && (
                  <p className="text-xs sm:text-sm text-[#5A536C] flex items-start gap-2">
                    <HelpCircle className="h-4 w-4 text-[#777087] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#302B46]">Why it matters:</strong> {q.rationale}
                    </span>
                  </p>
                )}

                {q.answer_note && !isEditing && (
                  <div className="rounded-2xl border border-[#B6E0CC] bg-[#EEF8F3] px-4 py-2.5 text-sm text-[#1E5640]">
                    <span className="font-bold">Client answer: </span>
                    {q.answer_note}
                  </div>
                )}

                {!readOnly && (
                  isEditing ? (
                    <div className="space-y-2.5 pt-2">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Record the client's answer here…"
                        className="br-input text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={savingId === q.id}
                          onClick={() => handleSaveNote(q, true)}
                          className="br-btn-primary py-1.5 text-xs"
                        >
                          Save &amp; mark answered
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="br-btn-secondary py-1.5 text-xs"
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
                        className="br-btn-secondary py-1.5 px-3 text-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[#6B4CB0]" />
                        {q.answer_note ? 'Edit answer' : 'Log client answer'}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === q.id}
                        onClick={() => handleSaveNote(q, !q.answered)}
                        className="text-xs font-bold text-[#4A317A] hover:text-[#302B46] px-2 py-1 transition-colors"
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
