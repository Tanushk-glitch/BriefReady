import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, GitBranch, Loader2, Sparkles, X } from 'lucide-react'
import { SAMPLE_REQUESTS } from '../lib/constants'
import { validateGithubRepoUrl } from '../lib/utils'

const DRAFT_KEY = 'briefready_guided_request_draft'

const STEPS = [
  { id: 1, title: 'Project details' },
  { id: 2, title: 'Client request' },
  { id: 3, title: 'Review & analyze' },
]

export default function CreateProjectFlow({
  mode = 'create',
  initialTitle = '',
  initialClient = '',
  initialRequest = '',
  initialRepoUrl = '',
  initialRepoBranch = '',
  onCancel,
  onSubmit,
}) {
  const [step, setStep] = useState(mode === 'reanalyze' ? 2 : 1)
  const [title, setTitle] = useState(initialTitle)
  const [clientName, setClientName] = useState(initialClient)
  const [shortDesc, setShortDesc] = useState('')
  const [repoUrl, setRepoUrl] = useState(initialRepoUrl)
  const [repoBranch, setRepoBranch] = useState(initialRepoBranch)
  const [rawRequest, setRawRequest] = useState(() => {
    if (mode === 'reanalyze') return initialRequest
    return localStorage.getItem(DRAFT_KEY) || initialRequest || ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const repoCheck = validateGithubRepoUrl(repoUrl)

  useEffect(() => {
    if (mode === 'create') {
      try {
        localStorage.setItem(DRAFT_KEY, rawRequest)
      } catch {
        // ignore storage errors
      }
    }
  }, [rawRequest, mode])

  const loadSample = (sample) => {
    setTitle(sample.title)
    setClientName(sample.client)
    setRawRequest(sample.text)
    setError('')
    setStep(2)
  }

  const handleNextFromStep2 = () => {
    if (rawRequest.trim().length < 10) {
      setError('Please paste at least 10 characters of the client request before continuing.')
      return
    }
    setError('')
    setStep(3)
  }

  const handleAnalyze = async () => {
    if (rawRequest.trim().length < 10) {
      setError('Please paste at least 10 characters of the client request.')
      setStep(2)
      return
    }
    if (!repoCheck.valid) {
      setError(repoCheck.error)
      setStep(1)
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
        try {
          localStorage.removeItem(DRAFT_KEY)
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setError(err?.message || 'Analysis failed. Your client request text has been kept safe.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-5 br-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A7A7A7] hover:text-[#F9F9F9] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {mode === 'reanalyze' ? 'Back to project' : 'Back to dashboard'}
        </button>
      </div>

      <div className="space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F9F9F9]">
          {mode === 'reanalyze' ? 'Update & re-analyze client request' : 'Create a new project brief'}
        </h1>
        <p className="text-xs sm:text-sm text-[#A7A7A7]">
          {mode === 'reanalyze'
            ? 'Your manual overrides, client answers, and checked deliverables will be preserved wherever items still match.'
            : 'Follow three simple steps. Your original client text is always preserved verbatim.'}
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2" aria-label="Project creation steps">
        {STEPS.map((s) => {
          const active = step === s.id
          const done = step > s.id
          return (
            <li
              key={s.id}
              className={`rounded-xl border px-3 py-2 flex items-center gap-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#E85002]/60 bg-[#E85002]/15 text-[#F9F9F9]'
                  : done
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-[#333333] bg-white/[0.03] text-[#646464]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold ${
                  active
                    ? 'bg-[#E85002] text-[#F9F9F9]'
                    : done
                      ? 'bg-emerald-500/30 text-emerald-200'
                      : 'bg-white/[0.06] text-[#646464]'
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          )
        })}
      </ol>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs sm:text-sm text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="br-glass p-5 sm:p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#F9F9F9]">Step 1: Project information</h2>
              <p className="text-xs sm:text-sm text-[#A7A7A7]">
                Give your brief a recognizable name. You can leave fields blank and update them later.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label htmlFor="proj-title" className="block text-xs font-semibold text-[#A7A7A7]">
                  Project name <span className="text-[#646464] font-normal">(optional)</span>
                </label>
                <input
                  id="proj-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., SalesPulse Analytics MVP"
                  className="br-input"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-client" className="block text-xs font-semibold text-[#A7A7A7]">
                  Client name <span className="text-[#646464] font-normal">(optional)</span>
                </label>
                <input
                  id="proj-client"
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g., Northstar Ops"
                  className="br-input"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-desc" className="block text-xs font-semibold text-[#A7A7A7]">
                Short internal note <span className="text-[#646464] font-normal">(optional)</span>
              </label>
              <input
                id="proj-desc"
                type="text"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="e.g., Inbound lead from Tuesday discovery call"
                className="br-input"
              />
            </div>

            {/* Optional Reference Repository */}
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
              <div className="grid sm:grid-cols-[1fr_140px] gap-2.5">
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
                  placeholder="Branch (main)"
                  className="br-input text-xs font-mono"
                />
              </div>
              {!repoCheck.valid && (
                <p className="text-[11px] text-rose-300">{repoCheck.error}</p>
              )}
            </div>

            {mode === 'create' && (
              <div className="pt-3 border-t border-[#333333] space-y-2">
                <p className="text-xs font-semibold text-[#A7A7A7]">
                  Want to test quickly? Load a realistic example request:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => loadSample(sample)}
                      className="rounded-xl border border-[#333333] bg-white/[0.04] hover:border-[#E85002]/60 hover:bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-[#D9C3AB] transition-colors"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button type="button" onClick={() => setStep(2)} className="br-btn-primary text-xs sm:text-sm">
                Next: Paste client request
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#F9F9F9]">Step 2: Paste the client request</h2>
              <p className="text-xs sm:text-sm text-[#A7A7A7]">
                Copy the client&apos;s email, RFP excerpt, or chat thread exactly as they wrote it.
                BriefReady preserves this text verbatim so you can trace every finding back to a real quote.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="raw-req" className="text-xs font-semibold text-[#A7A7A7]">
                  Original client request <span className="text-[#E85002]">*</span>
                </label>
                <span className="text-xs font-mono text-[#646464]">
                  {rawRequest.length} chars
                </span>
              </div>
              <textarea
                id="raw-req"
                rows={10}
                value={rawRequest}
                onChange={(e) => {
                  setRawRequest(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Example: Hi team, we need a modern, simple dashboard with Stripe billing and Google login. We'd like to launch in 2 weeks..."
                className="br-input leading-relaxed resize-y"
              />
              <p className="text-[11px] text-[#646464]">
                Your draft is saved automatically in this browser while you type.
              </p>
            </div>

            {mode === 'create' && (
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setTitle(sample.title)
                      setClientName(sample.client)
                      setRawRequest(sample.text)
                      setError('')
                    }}
                    className="rounded-xl border border-[#333333] bg-white/[0.04] hover:border-[#E85002]/60 px-3 py-1 text-xs font-medium text-[#D9C3AB] transition-colors"
                  >
                    Use: {sample.title}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <button type="button" onClick={() => setStep(1)} className="br-btn-secondary text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button type="button" onClick={handleNextFromStep2} className="br-btn-primary text-xs sm:text-sm">
                Next: Review &amp; analyze
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-[#F9F9F9]">Step 3: Ready to analyze</h2>
              <p className="text-xs sm:text-sm text-[#A7A7A7]">
                Confirm the details below. BriefReady will extract requirements, flag vague wording
                and missing facts, draft client questions, and create an editable brief.
              </p>
            </div>

            <div className="rounded-xl border border-[#333333] bg-black/50 p-4 space-y-3 text-xs sm:text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] font-medium text-[#646464]">Project name</span>
                  <div className="font-semibold text-[#F9F9F9]">
                    {title.trim() || 'Will be derived from request'}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-medium text-[#646464]">Client</span>
                  <div className="font-semibold text-[#F9F9F9]">
                    {clientName.trim() || 'Not specified'}
                  </div>
                </div>
                {!repoCheck.empty && repoCheck.valid && (
                  <div className="sm:col-span-2">
                    <span className="text-[11px] font-medium text-[#646464]">Reference Repository</span>
                    <div className="font-mono text-xs text-emerald-300">
                      {repoCheck.slug} {repoBranch.trim() ? `(${repoBranch.trim()})` : ''}
                    </div>
                  </div>
                )}
              </div>
              <div className="pt-2.5 border-t border-[#333333]">
                <span className="text-[11px] font-mono text-[#646464]">
                  Request preview ({rawRequest.length} chars)
                </span>
                <p className="mt-1 text-xs text-[#A7A7A7] whitespace-pre-wrap line-clamp-6 leading-relaxed">
                  {rawRequest}
                </p>
              </div>
            </div>

            {submitting && (
              <div className="rounded-xl border border-[#E85002]/40 bg-[#E85002]/10 p-3.5 flex items-center gap-3 text-xs sm:text-sm text-[#F9F9F9]">
                <Loader2 className="h-4 w-4 animate-spin shrink-0 text-[#E85002]" />
                <div>
                  <div className="font-bold">Analyzing client request…</div>
                  <p className="text-xs text-[#A7A7A7]">
                    Identifying requirements, verifying verbatim quotes, flagging vague wording, and drafting clarification questions.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep(2)}
                className="br-btn-secondary text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Edit text
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleAnalyze}
                className="br-btn-primary px-5 text-xs sm:text-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {mode === 'reanalyze' ? 'Re-analyze & save new version' : 'Analyze client request'}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
