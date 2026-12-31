import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HelpCircle,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import AmbientMeshBackground from './AmbientMeshBackground'

export default function LandingPage({
  onGetStarted,
  onSignIn,
  onTryDemo,
  demoLoading,
  demoError,
}) {
  return (
    <div className="relative min-h-screen br-dark-canvas text-[#FFE2D2] flex flex-col">
      <AmbientMeshBackground />
      {/* Slim Top Navigation */}
      <header className="relative z-20 sticky top-0 bg-[#1A0C12]/50 backdrop-blur-2xl border-b border-[#FFE2D2]/[0.14]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BrandLogo showTagline />
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#A7A7A7]">
            <a href="#how-it-works" className="hover:text-[#F9F9F9] transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-[#F9F9F9] transition-colors">
              Capabilities
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSignIn}
              className="px-3.5 py-1.5 text-xs font-medium text-[#A7A7A7] hover:text-[#F9F9F9] hover:bg-white/[0.06] rounded-xl transition-colors"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="br-btn-primary hidden sm:inline-flex py-1.5 px-3.5 text-xs"
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E85002]/35 bg-[#E85002]/10 px-3 py-1 text-xs font-semibold text-[#D9C3AB]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E85002]" />
                Clarity Before Commitment
              </div>

              <h1 className="text-3xl sm:text-[44px] font-bold tracking-tight text-[#F9F9F9] leading-[1.12] max-w-[17ch]">
                Turn vague client requests into clear project briefs
              </h1>

              <p className="text-sm sm:text-base text-[#A7A7A7] leading-relaxed max-w-[52ch]">
                Paste an email, RFP note, or chat message. BriefReady highlights what is
                confirmed, flags vague words and missing details, drafts questions for your
                client, and builds an editable brief you can export as a PDF.
              </p>

              {demoError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
                >
                  {demoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo px-5 py-2.5 text-sm"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#E85002]" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-[#E85002]" />
                  )}
                  Try Demo — Explore BriefReady
                </button>

                <button
                  type="button"
                  onClick={onGetStarted}
                  className="br-btn-primary px-5 py-2.5 text-sm"
                >
                  Get started free
                </button>
              </div>

              <p className="text-xs text-[#646464] flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#E85002]" />
                Demo mode opens an isolated, read-only sample workspace — no account needed.
              </p>
            </div>

            {/* Grounded Sample Preview Card */}
            <div className="br-glass p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[#333333] pb-3.5">
                <div>
                  <div className="text-sm font-bold text-[#F9F9F9]">
                    SalesPulse B2B SaaS MVP
                  </div>
                  <div className="text-xs text-[#646464] mt-0.5 font-mono">
                    Northstar Ops · Sample trace
                  </div>
                </div>
                <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
                  Needs clarification
                </span>
              </div>

              <div className="rounded-xl bg-black/50 border border-[#333333] p-4 text-xs sm:text-sm leading-relaxed text-[#A7A7A7]">
                &ldquo;We need a{' '}
                <span className="rounded bg-amber-500/15 border-b border-dashed border-amber-400 px-1 text-amber-200 font-medium">
                  modern, simple
                </span>{' '}
                analytics dashboard with{' '}
                <span className="rounded bg-emerald-500/15 border-b border-emerald-400 px-1 text-emerald-200 font-medium">
                  Stripe subscriptions
                </span>{' '}
                and a mobile app in{' '}
                <span className="rounded bg-rose-500/15 border-b border-rose-400 px-1 text-rose-200 font-medium">
                  2 weeks on a tight budget
                </span>
                .&rdquo;
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 py-2.5 px-2">
                  <div className="text-lg font-bold font-mono text-emerald-300 tabular-nums">3</div>
                  <div className="text-[11px] font-medium text-emerald-200/80">Confirmed</div>
                </div>
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 py-2.5 px-2">
                  <div className="text-lg font-bold font-mono text-amber-300 tabular-nums">4</div>
                  <div className="text-[11px] font-medium text-amber-200/80">Unclear</div>
                </div>
                <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 py-2.5 px-2">
                  <div className="text-lg font-bold font-mono text-rose-300 tabular-nums">3</div>
                  <div className="text-[11px] font-medium text-rose-200/80">Missing</div>
                </div>
              </div>

              <div className="rounded-xl border border-[#333333] bg-white/[0.03] p-3 flex items-start gap-2.5">
                <HelpCircle className="h-4 w-4 text-[#E85002] mt-0.5 shrink-0" />
                <div className="text-xs text-[#A7A7A7] leading-relaxed">
                  <span className="font-semibold text-[#F9F9F9]">Top question to ask:</span>{' '}
                  Which deadline is firm for v1, and can the mobile app wait until phase 2?
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-[#333333] bg-white/[0.02] py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-xl space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F9F9F9]">
                How BriefReady works
              </h2>
              <p className="text-sm text-[#A7A7A7]">
                Three straightforward steps before you quote effort or commit to a deadline.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {[
                {
                  step: '01',
                  icon: FileText,
                  title: 'Paste the client request',
                  desc: 'Drop in an email, meeting note, or RFP message as written. BriefReady keeps the original text verbatim for reference.',
                },
                {
                  step: '02',
                  icon: AlertTriangle,
                  title: 'Review gaps and vague words',
                  desc: 'See every requirement labeled Confirmed, Needs clarification, or Missing — linked back to the exact sentence that triggered it.',
                },
                {
                  step: '03',
                  icon: ClipboardCheck,
                  title: 'Ask questions and export your brief',
                  desc: 'Share prioritized questions with your client, record their answers, edit your structured brief, and download a clean PDF.',
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.step} className="br-glass p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E85002]/30 bg-[#E85002]/10 text-[#E85002]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#646464]">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#F9F9F9]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">{item.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Core Benefits */}
        <section id="features" className="border-t border-[#333333] py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: 'No invented facts',
                  desc: 'Confirmed items must match exact client words. Missing budget, dates, or roles stay clearly marked "To be confirmed."',
                },
                {
                  title: 'Client-ready clarification list',
                  desc: 'Generate non-redundant questions sorted by priority, copy them in one click, and log answers right beside each question.',
                },
                {
                  title: 'Safe manual overrides',
                  desc: 'Update a requirement after a call while keeping the original analysis intact so your team has an honest audit trail.',
                },
                {
                  title: 'Deliverables checklist',
                  desc: 'Track project milestones from discovery through launch. Add, edit, check off, or remove items as scope evolves.',
                },
                {
                  title: 'Version history that sticks',
                  desc: 'Every edit and re-analysis creates a new snapshot while preserving your overrides, answers, and checked tasks.',
                },
                {
                  title: 'Private workspaces & PDF export',
                  desc: 'Each account sees only its own projects. Download structured PDF or Markdown briefs ready to send to stakeholders.',
                },
              ].map((feat) => (
                <div key={feat.title} className="br-glass p-5 space-y-1.5">
                  <h3 className="text-sm font-bold text-[#F9F9F9]">{feat.title}</h3>
                  <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>

            {/* Bottom Call to Action */}
            <div className="mt-10 br-glass-strong p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border-[#E85002]/30">
              <div className="space-y-1 max-w-xl">
                <h2 className="text-lg sm:text-xl font-bold text-[#F9F9F9]">
                  Ready to review your next client request?
                </h2>
                <p className="text-xs sm:text-sm text-[#A7A7A7]">
                  Explore the sample workspace instantly, or create your own private account.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo px-4 py-2 text-xs sm:text-sm"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#E85002]" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-[#E85002]" />
                  )}
                  Try Demo
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="br-btn-primary px-4 py-2 text-xs sm:text-sm"
                >
                  Create account
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#FFE2D2]/[0.14] bg-[#1A0C12]/45 backdrop-blur-2xl py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#646464]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#F9F9F9]">BriefReady</span>
            <span>·</span>
            <span>Clarity Before Commitment</span>
          </div>
          <span>Evidence-backed project briefs for agencies, freelancers, and product teams.</span>
        </div>
      </footer>
    </div>
  )
}
