import { useEffect, useState } from 'react'
import { AlertCircle, Check, Loader2, X } from 'lucide-react'
import { SAMPLE_REQUESTS } from '../lib/constants'

const DRAFT_KEY = 'briefready_unsaved_request_draft'

const ANALYSIS_STEPS = [
  'Triaging clauses & intent',
  'Matching domain playbooks',
  'Validating verbatim quotes',
]

export default function NewProjectModal({
  mode = 'create', // 'create' | 'reanalyze'
  initialTitle = '',
  initialClient = '',
  initialRequest = '',
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState(initialTitle)
  const [clientName, setClientName] = useState(initialClient)
  const [rawRequest, setRawRequest] = useState(() => {
    if (mode === 'reanalyze') return initialRequest
    return localStorage.getItem(DRAFT_KEY) || initialRequest || ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode === 'create') {
      localStorage.setItem(DRAFT_KEY, rawRequest)
    }
  }, [rawRequest, mode])

  useEffect(() => {
    if (!submitting) {
      setStepIdx(0)
      return
    }
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev < ANALYSIS_STEPS.length - 1 ? prev + 1 : prev))
    }, 650)
    return () => clearInterval(timer)
  }, [submitting])

  const handleLoadSample = (sample) => {
    setTitle(sample.title)
    setClientName(sample.client)
    setRawRequest(sample.text)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (rawRequest.trim().length < 10) {
      setError('Please paste at least 10 characters of the client request.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({
        title: title.trim() || undefined,
        client_name: clientName.trim() || undefined,
        raw_request: rawRequest,
      })
      if (mode === 'create') {
        localStorage.removeItem(DRAFT_KEY)
      }
      onClose()
    } catch (err) {
      setError(err?.message || 'Analysis failed. Your client request has been preserved.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-lg bg-[#131217] border border-[#24212C] overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#24212C]">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F3EF]">
              {mode === 'create'
                ? 'Analyze New Client Request'
                : 'Edit & Re-Analyze Client Request'}
            </h2>
            <p className="text-[11px] text-[#9E99A8] mt-0.5">
              Input is preserved locally — every extracted item maps verbatim to your text.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#9E99A8] hover:bg-[#1A1821] hover:text-[#F5F3EF] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-[#F43F5E]/40 bg-[#F43F5E]/10 p-3 text-xs text-[#F5F3EF]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F43F5E] mt-0.5" />
              <div>
                <div className="font-semibold">Could not complete analysis</div>
                <p className="text-[#9E99A8] mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-1.5">
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#6B6678]">
                Sample Requests
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="rounded-md bg-[#0C0B0E] hover:bg-[#1A1821] border border-[#24212C] hover:border-[#E07A5F]/40 px-2.5 py-1 text-[11px] text-[#9E99A8] hover:text-[#F5F3EF] transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#9E99A8] mb-1.5">
                Project Title <span className="text-[#6B6678]">(optional)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Auto-derived if left blank"
                className="br-input text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#9E99A8] mb-1.5">
                Client Name <span className="text-[#6B6678]">(optional)</span>
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g., Kaveri Roasters"
                className="br-input text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-medium text-[#9E99A8]">
                Unstructured Client Request <span className="text-[#F43F5E]">*</span>
              </label>
              <span className="font-mono text-[10px] text-[#6B6678]">
                {rawRequest.length} chars
              </span>
            </div>
            <textarea
              rows={8}
              value={rawRequest}
              onChange={(e) => setRawRequest(e.target.value)}
              placeholder="Paste the client email, Slack thread, or RFP message verbatim…"
              className="br-input text-[12.5px] leading-relaxed resize-y"
              required
            />
          </div>

          {/* Loading Progress Steps */}
          {submitting && (
            <div className="rounded-md border border-[#24212C] bg-[#0C0B0E] px-3.5 py-2.5 flex flex-wrap items-center gap-4">
              {ANALYSIS_STEPS.map((label, idx) => {
                const done = idx < stepIdx
                const current = idx === stepIdx
                return (
                  <div key={label} className="flex items-center gap-1.5 text-[11px]">
                    {done ? (
                      <Check className="h-3.5 w-3.5 text-[#34D399]" />
                    ) : current ? (
                      <Loader2 className="h-3.5 w-3.5 text-[#E07A5F] animate-spin" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#363142] mx-1" />
                    )}
                    <span className={done || current ? 'text-[#F5F3EF]' : 'text-[#6B6678]'}>
                      {label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#24212C]">
            <button type="button" onClick={onClose} className="br-btn-secondary py-2 px-3.5">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="br-btn-primary py-2 px-4"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing…
                </>
              ) : mode === 'create' ? (
                'Analyze Request'
              ) : (
                'Re-Analyze & Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
