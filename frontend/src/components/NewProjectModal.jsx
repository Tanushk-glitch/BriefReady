import { useEffect, useState } from 'react'
import { AlertCircle, Loader2, Sparkles, X } from 'lucide-react'
import { SAMPLE_REQUESTS } from '../lib/constants'

const DRAFT_KEY = 'briefready_unsaved_request_draft'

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
  const [error, setError] = useState('')

  // Continuously preserve user input so errors or accidental closes never wipe text.
  useEffect(() => {
    if (mode === 'create') {
      localStorage.setItem(DRAFT_KEY, rawRequest)
    }
  }, [rawRequest, mode])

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
      // NEVER wipe rawRequest on error!
      setError(err?.message || 'Analysis failed. Your client request has been preserved.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[#0F172A] border border-[#1E293B] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E293B]">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-400" />
              {mode === 'create'
                ? 'Analyze New Client Request'
                : 'Edit & Re-Analyze Client Request'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Input is always preserved locally — errors never clear your pasted message.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <div className="font-semibold">Could not complete analysis</div>
                <p className="text-rose-200/90 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                Try a sample request
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="rounded-md bg-[#111827] hover:bg-slate-800 border border-[#1E293B] px-2.5 py-1 text-[11px] text-sky-300 transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Project Title <span className="text-slate-500">(optional)</span>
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
              <label className="block text-[11px] font-medium text-slate-300 mb-1">
                Client Name <span className="text-slate-500">(optional)</span>
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g., Northstar Ops"
                className="br-input text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-medium text-slate-300">
                Unstructured Client Request <span className="text-rose-400">*</span>
              </label>
              <span className="font-mono text-[10px] text-slate-500">
                {rawRequest.length} chars
              </span>
            </div>
            <textarea
              rows={8}
              value={rawRequest}
              onChange={(e) => setRawRequest(e.target.value)}
              placeholder="Paste the client email, Slack thread, or RFP message verbatim…"
              className="br-input text-[13px] leading-relaxed resize-y"
              required
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#1E293B]">
            <p className="text-[10.5px] text-slate-500">
              Runs BERT triage → MongoDB RAG → Verbatim Quote Validator.
            </p>
            <div className="flex items-center gap-2 shrink-0">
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
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    {mode === 'create' ? 'Analyze Brief' : 'Re-Analyze & Save Version'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
