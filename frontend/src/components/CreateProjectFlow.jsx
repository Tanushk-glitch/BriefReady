import { useEffect, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react'
import { SAMPLE_REQUESTS } from '../lib/constants'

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
  onCancel,
  onSubmit,
}) {
  const [step, setStep] = useState(mode === 'reanalyze' ? 2 : 1)
  const [title, setTitle] = useState(initialTitle)
  const [clientName, setClientName] = useState(initialClient)
  const [shortDesc, setShortDesc] = useState('')
  const [rawRequest, setRawRequest] = useState(() => {
    if (mode === 'reanalyze') return initialRequest
    return localStorage.getItem(DRAFT_KEY) || initialRequest || ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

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
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({
        title: title.trim() || undefined,
        client_name: clientName.trim() || undefined,
        raw_request: rawRequest,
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
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 space-y-6 br-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#777087] hover:text-[#302B46] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {mode === 'reanalyze' ? 'Back to project' : 'Back to dashboard'}
        </button>
      </div>

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#302B46]">
          {mode === 'reanalyze' ? 'Update & re-analyze client request' : 'Create a new project brief'}
        </h1>
        <p className="text-sm text-[#777087]">
          {mode === 'reanalyze'
            ? 'Your manual overrides, client answers, and checked deliverables will be preserved wherever items still match.'
            : 'Follow three simple steps. Your original client text is always preserved verbatim.'}
        </p>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2.5" aria-label="Project creation steps">
        {STEPS.map((s) => {
          const active = step === s.id
          const done = step > s.id
          return (
            <li
              key={s.id}
              className={`rounded-2xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                active
                  ? 'border-[#F0B4CA] bg-[#FDF0F5] text-[#302B46] shadow-card'
                  : done
                    ? 'border-[#B6E0CC] bg-[#EEF8F3] text-[#1E5640]'
                    : 'border-[#EAE4F2] bg-white/90 text-[#777087]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  active
                    ? 'bg-[#302B46] text-white'
                    : done
                      ? 'bg-[#348A67] text-white'
                      : 'bg-[#F4EFFC] text-[#777087]'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          )
        })}
      </ol>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] p-4 text-sm text-[#7D2949]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="br-card rounded-3xl p-6 sm:p-7 space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#302B46]">Step 1: Project information</h2>
              <p className="text-sm text-[#777087]">
                Give your brief a recognizable name. You can leave fields blank and update them later.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="proj-title" className="block text-sm font-semibold text-[#302B46]">
                  Project name <span className="text-[#777087] font-normal">(optional)</span>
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
                <label htmlFor="proj-client" className="block text-sm font-semibold text-[#302B46]">
                  Client name <span className="text-[#777087] font-normal">(optional)</span>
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
              <label htmlFor="proj-desc" className="block text-sm font-semibold text-[#302B46]">
                Short internal note <span className="text-[#777087] font-normal">(optional)</span>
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

            {mode === 'create' && (
              <div className="pt-4 border-t border-[#EAE4F2] space-y-2.5">
                <p className="text-xs font-semibold text-[#777087]">
                  Want to test quickly? Load a realistic example request:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => loadSample(sample)}
                      className="rounded-full border border-[#DCCCF5] bg-[#F4EFFC] hover:bg-[#EAE0FA] px-3.5 py-1.5 text-xs font-semibold text-[#4A317A] transition-colors"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setStep(2)} className="br-btn-primary">
                Next: Paste client request
                <ArrowRight className="h-4 w-4 text-[#F4BBD0]" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#302B46]">Step 2: Paste the client request</h2>
              <p className="text-sm text-[#777087]">
                Copy the client&apos;s email, RFP excerpt, or chat thread exactly as they wrote it.
                BriefReady preserves this text verbatim so you can trace every finding back to a real quote.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="raw-req" className="text-sm font-semibold text-[#302B46]">
                  Original client request <span className="text-[#C95C84]">*</span>
                </label>
                <span className="text-xs font-mono text-[#777087]">
                  {rawRequest.length} characters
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
              <p className="text-xs text-[#777087]">
                Your draft is saved automatically in this browser while you type.
              </p>
            </div>

            {mode === 'create' && (
              <div className="flex flex-wrap gap-2">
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
                    className="rounded-full border border-[#DCCCF5] bg-[#F4EFFC] hover:bg-[#EAE0FA] px-3 py-1 text-xs font-semibold text-[#4A317A] transition-colors"
                  >
                    Use: {sample.title}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="br-btn-secondary">
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button type="button" onClick={handleNextFromStep2} className="br-btn-primary">
                Next: Review &amp; analyze
                <ArrowRight className="h-4 w-4 text-[#F4BBD0]" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#302B46]">Step 3: Ready to analyze</h2>
              <p className="text-sm text-[#777087]">
                Confirm the details below. BriefReady will extract requirements, flag vague wording
                and missing facts, draft client questions, and create an editable brief.
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAE4F2] bg-[#FAF8FC] p-4 space-y-3 text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-xs font-medium text-[#777087]">Project name</span>
                  <div className="font-bold text-[#302B46]">
                    {title.trim() || 'Will be derived from request'}
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-[#777087]">Client</span>
                  <div className="font-bold text-[#302B46]">
                    {clientName.trim() || 'Not specified'}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-[#EAE4F2]">
                <span className="text-xs font-medium text-[#777087]">
                  Request preview ({rawRequest.length} characters)
                </span>
                <p className="mt-1 text-xs text-[#302B46] whitespace-pre-wrap line-clamp-6 leading-relaxed">
                  {rawRequest}
                </p>
              </div>
            </div>

            {submitting && (
              <div className="rounded-2xl border border-[#DCCCF5] bg-[#F4EFFC] p-4 flex items-center gap-3 text-sm text-[#4A317A]">
                <Loader2 className="h-5 w-5 animate-spin shrink-0 text-[#6B4CB0]" />
                <div>
                  <div className="font-bold">Analyzing client request…</div>
                  <p className="text-xs text-[#594A78]">
                    Identifying requirements, verifying verbatim quotes, flagging vague wording, and drafting clarification questions.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep(2)}
                className="br-btn-secondary"
              >
                <ArrowLeft className="h-4 w-4" />
                Edit text
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleAnalyze}
                className="br-btn-accent px-6"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#5A3E92]" />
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
