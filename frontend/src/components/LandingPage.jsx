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

export default function LandingPage({
  onGetStarted,
  onSignIn,
  onTryDemo,
  demoLoading,
  demoError,
}) {
  return (
    <div className="min-h-screen br-pastel-canvas text-[#302B46] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-[#EAE4F2]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo showTagline />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#777087]">
            <a href="#how-it-works" className="hover:text-[#302B46] transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-[#302B46] transition-colors">
              What you get
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-[#302B46] hover:bg-[#FDF0F5] rounded-full transition-colors"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="br-btn-primary hidden sm:inline-flex"
            >
              Get started
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DCCCF5] bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#4A317A] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#7C5CB8]" />
                Clarity Before Commitment
              </div>

              <h1 className="text-4xl sm:text-[46px] font-bold tracking-tight text-[#302B46] leading-[1.12] max-w-[17ch]">
                Turn vague client requests into clear project briefs
              </h1>

              <p className="text-base sm:text-lg text-[#5A536C] leading-relaxed max-w-[52ch]">
                Paste an email, RFP note, or chat message. BriefReady highlights what is
                confirmed, flags vague words and missing details, drafts questions for your
                client, and builds an editable brief you can export as a PDF.
              </p>

              {demoError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] px-4 py-3 text-sm text-[#7D2949]"
                >
                  {demoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo px-6 py-3 text-sm"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-[#5A3E92]" />
                  )}
                  Try Demo — Explore BriefReady
                </button>

                <button
                  type="button"
                  onClick={onGetStarted}
                  className="br-btn-primary px-6 py-3 text-sm"
                >
                  Get started free
                </button>
              </div>

              <p className="text-xs font-medium text-[#777087] flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#6B4CB0]" />
                Demo mode opens an isolated, read-only sample workspace — no account needed.
              </p>
            </div>

            {/* Grounded Sample Preview Card */}
            <div className="br-card rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#EAE4F2] pb-4">
                <div>
                  <div className="text-base font-bold text-[#302B46]">
                    SalesPulse B2B SaaS MVP
                  </div>
                  <div className="text-xs text-[#777087] mt-0.5">Northstar Ops · Sample analysis</div>
                </div>
                <span className="rounded-full border border-[#F0B4CA] bg-[#FDF0F5] px-3 py-1 text-xs font-semibold text-[#7D2949]">
                  Needs clarification
                </span>
              </div>

              <div className="rounded-2xl bg-[#FAF8FC] border border-[#EAE4F2] p-4 text-sm leading-relaxed text-[#302B46]">
                &ldquo;We need a{' '}
                <span className="rounded-md bg-[#FFF1EA] border-b-2 border-dashed border-[#D97A52] px-1 text-[#5F2914] font-medium">
                  modern, simple
                </span>{' '}
                analytics dashboard with{' '}
                <span className="rounded-md bg-[#E3F4EC] border-b-2 border-[#4CA17E] px-1 text-[#164230] font-medium">
                  Stripe subscriptions
                </span>{' '}
                and a mobile app in{' '}
                <span className="rounded-md bg-[#FDF0F5] border-b-2 border-[#C95C84] px-1 text-[#611D38] font-medium">
                  2 weeks on a tight budget
                </span>
                .&rdquo;
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-[#B6E0CC] bg-[#EEF8F3] py-3 px-2">
                  <div className="text-xl font-bold text-[#1E5640] tabular-nums">3</div>
                  <div className="text-xs font-semibold text-[#2D6E54]">Confirmed</div>
                </div>
                <div className="rounded-2xl border border-[#F7C5AE] bg-[#FFF1EA] py-3 px-2">
                  <div className="text-xl font-bold text-[#7C3A20] tabular-nums">4</div>
                  <div className="text-xs font-semibold text-[#8C4527]">Unclear</div>
                </div>
                <div className="rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] py-3 px-2">
                  <div className="text-xl font-bold text-[#7D2949] tabular-nums">3</div>
                  <div className="text-xs font-semibold text-[#8C3355]">Missing</div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#C4D8F6] bg-[#EFF5FD] p-3.5 flex items-start gap-2.5">
                <HelpCircle className="h-4 w-4 text-[#254A7C] mt-0.5 shrink-0" />
                <div className="text-xs text-[#302B46] leading-relaxed">
                  <span className="font-semibold text-[#254A7C]">Top question to ask:</span>{' '}
                  Which deadline is firm for v1, and can the mobile app wait until phase 2?
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-[#EAE4F2] bg-white/75 backdrop-blur py-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#302B46]">
                How BriefReady works
              </h2>
              <p className="text-sm sm:text-base text-[#777087]">
                Three straightforward steps before you quote effort or commit to a deadline.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  step: 'Step 1',
                  icon: FileText,
                  tint: 'bg-[#EFF5FD] text-[#254A7C] border-[#C4D8F6]',
                  pill: 'bg-[#D8E5FA] text-[#254A7C]',
                  title: 'Paste the client request',
                  desc: 'Drop in an email, meeting note, or RFP message as written. BriefReady keeps the original text verbatim for reference.',
                },
                {
                  step: 'Step 2',
                  icon: AlertTriangle,
                  tint: 'bg-[#FFF1EA] text-[#7C3A20] border-[#F7C5AE]',
                  pill: 'bg-[#FFD5C2] text-[#7C3A20]',
                  title: 'Review gaps and vague words',
                  desc: 'See every requirement labeled Confirmed, Needs clarification, or Missing — linked back to the exact sentence that triggered it.',
                },
                {
                  step: 'Step 3',
                  icon: ClipboardCheck,
                  tint: 'bg-[#EEF8F3] text-[#1E5640] border-[#B6E0CC]',
                  pill: 'bg-[#CDEBDD] text-[#1E5640]',
                  title: 'Ask questions and export your brief',
                  desc: 'Share prioritized questions with your client, record their answers, edit your structured brief, and download a clean PDF.',
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.step} className="br-card rounded-3xl p-6 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${item.tint}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.pill}`}>
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#302B46]">{item.title}</h3>
                    <p className="text-sm text-[#777087] leading-relaxed">{item.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Core Benefits */}
        <section id="features" className="border-t border-[#EAE4F2] py-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  tint: 'bg-[#EEF8F3] border-[#B6E0CC]',
                  title: 'No invented facts',
                  desc: 'Confirmed items must match exact client words. Missing budget, dates, or roles stay clearly marked "To be confirmed."',
                },
                {
                  tint: 'bg-[#EFF5FD] border-[#C4D8F6]',
                  title: 'Client-ready clarification list',
                  desc: 'Generate non-redundant questions sorted by priority, copy them in one click, and log answers right beside each question.',
                },
                {
                  tint: 'bg-[#F4EFFC] border-[#DCCCF5]',
                  title: 'Safe manual overrides',
                  desc: 'Update a requirement after a call while keeping the original analysis intact so your team has an honest audit trail.',
                },
                {
                  tint: 'bg-[#FFF1EA] border-[#F7C5AE]',
                  title: 'Deliverables checklist',
                  desc: 'Track project milestones from discovery through launch. Add, edit, check off, or remove items as scope evolves.',
                },
                {
                  tint: 'bg-[#FDF0F5] border-[#F0B4CA]',
                  title: 'Version history that sticks',
                  desc: 'Every edit and re-analysis creates a new snapshot while preserving your overrides, answers, and checked tasks.',
                },
                {
                  tint: 'bg-white border-[#EAE4F2]',
                  title: 'Private workspaces & PDF export',
                  desc: 'Each account sees only its own projects. Download structured PDF or Markdown briefs ready to send to stakeholders.',
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className={`rounded-3xl border p-6 space-y-2 shadow-card ${feat.tint}`}
                >
                  <h3 className="text-sm font-bold text-[#302B46]">{feat.title}</h3>
                  <p className="text-sm text-[#5A536C] leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>

            {/* Bottom Call to Action */}
            <div className="mt-12 rounded-3xl bg-gradient-to-r from-[#302B46] via-[#3F3760] to-[#302B46] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-elevated">
              <div className="space-y-1.5 max-w-xl">
                <h2 className="text-xl sm:text-2xl font-bold text-white">
                  Ready to review your next client request?
                </h2>
                <p className="text-sm text-[#DDD6EE]">
                  Explore the sample workspace instantly, or create your own private account.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo px-5 py-2.5"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Try Demo
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  Create account
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EAE4F2] bg-white/80 backdrop-blur py-6">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#777087]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#302B46]">BriefReady</span>
            <span>·</span>
            <span>Clarity Before Commitment</span>
          </div>
          <span>Evidence-backed project briefs for agencies, freelancers, and product teams.</span>
        </div>
      </footer>
    </div>
  )
}
