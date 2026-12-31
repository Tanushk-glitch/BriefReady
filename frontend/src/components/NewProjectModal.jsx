import { useEffect, useState } from 'react'
import { AlertCircle, Check, GitBranch, Loader2, X } from 'lucide-react'
import { SAMPLE_REQUESTS } from '../lib/constants'
import { validateGithubRepoUrl } from '../lib/utils'

const DRAFT_KEY = 'briefready_unsaved_request_draft'

const ANALYSIS_STEPS = [
  'Triaging clauses & intent',
  'Matching domain playbooks',
  'Validating verbatim quotes',
]

export default function NewProjectModal({
  mode = 'create',
  initialTitle = '',
  initialClient = '',
  initialRequest = '',
  initialRepoUrl = '',
  initialRepoBranch = '',
  onClose,
  onSubmit,
}) {
  const [title, setTitle] = useState(initialTitle)
  const [clientName, setClientName] = useState(initialClient)
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl)
  const [repoBranch, setRepoBranch] = useState(initialRepoBranch)
  const [rawRequest, setRawRequest] = useState(() => {
    if (mode === 'reanalyze') return initialRequest
    return localStorage.getItem(DRAFT_KEY) || initialRequest || ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [error, setError] = useState('')

  const repoCheck = validateGithubRepoUrl(repoUrl)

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
    if (!repoCheck.valid) {
      setError(repoCheck.error)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({
        title: title.trim() || undefined,
        client_name: clientName.trim() || undefined,
        raw_request: rawRequest,
        repo_url: repoUrl.trim() || undefined,
        repo_branch: repoBranch.trim() || undefined,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl br-glass-strong overflow-hidden flex flex-col max-h-[92vh] br-fade-in">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="text-sm font-semibold text-[#F9F9F9]">
              {mode === 'create'
                ? 'Analyze New Client Request'
                : 'Edit & Re-Analyze Client Request'}
            </h2>
            <p className="text-[11px] text-[#A7A7A7] mt-0.5">
              Input is preserved locally — every extracted item maps verbatim to your text.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#646464] hover:bg-white/[0.08] hover:text-[#F9F9F9] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-[#F9F9F9]">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <div className="font-semibold">Could not complete analysis</div>
                <p className="text-rose-200/80 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#646464]">
                Sample Requests
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleLoadSample(sample)}
                    className="rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-[#E85002]/60 px-3 py-1 text-[11px] text-[#A7A7A7] hover:text-[#F9F9F9] transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-medium text-[#A7A7A7] mb-1.5">
                Project Title <span className="text-[#646464]">(optional)</span>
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
              <label className="block text-[11px] font-medium text-[#A7A7A7] mb-1.5">
                Client Name <span className="text-[#646464]">(optional)</span>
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

          {/* Reference Repository (Optional) */}
          <div className="br-glass-inner p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F9F9F9]">
                <GitBranch className="h-3.5 w-3.5 text-[#E85002]" />
                Reference Repository
                <span className="text-[#646464] font-normal">(optional)</span>
              </div>
              {!repoCheck.empty && repoCheck.valid && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-300">
                  {repoCheck.slug}
                  <button
                    type="button"
                    onClick={() => {
                      setRepoUrl('')
                      setRepoBranch('')
                    }}
                    aria-label="Clear reference repository"
                    className="hover:text-[#F9F9F9]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-[1fr_140px]">
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="br-input text-xs font-mono"
              />
              <input
                type="text"
                value={repoBranch}
                onChange={(e) => setRepoBranch(e.target.value)}
                placeholder="Branch (e.g. main)"
                className="br-input text-xs font-mono"
              />
            </div>
            {!repoCheck.valid && (
              <p className="text-[11px] text-rose-300">{repoCheck.error}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-medium text-[#A7A7A7]">
                Unstructured Client Request <span className="text-[#E85002]">*</span>
              </label>
              <span className="font-mono text-[10px] text-[#646464]">
                {rawRequest.length} chars
              </span>
            </div>
            <textarea
              rows={7}
              value={rawRequest}
              onChange={(e) => setRawRequest(e.target.value)}
              placeholder="Paste the client email, Slack thread, or RFP message verbatim…"
              className="br-input text-[12.5px] leading-relaxed resize-y"
              required
            />
          </div>

          {/* Loading Progress Steps */}
          {submitting && (
            <div className="br-glass-inner px-3.5 py-2.5 flex flex-wrap items-center gap-4">
              {ANALYSIS_STEPS.map((label, idx) => {
                const done = idx < stepIdx
                const current = idx === stepIdx
                return (
                  <div key={label} className="flex items-center gap-1.5 text-[11px]">
                    {done ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : current ? (
                      <Loader2 className="h-3.5 w-3.5 text-[#E85002] animate-spin" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#333333] mx-1" />
                    )}
                    <span className={`font-mono ${done || current ? 'text-[#F9F9F9]' : 'text-[#646464]'}`}>
                      {label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
            <button type="button" onClick={onClose} className="br-btn-secondary py-1.5 px-4 text-xs">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !repoCheck.valid}
              className="br-btn-primary py-1.5 px-4 text-xs"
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
