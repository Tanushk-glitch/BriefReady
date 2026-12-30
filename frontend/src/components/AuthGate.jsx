import { SignIn, SignUp } from '@clerk/react'
import { ArrowLeft, CheckCircle2, Info, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { useAuthBridge } from '../hooks/useAuthContext'

export default function AuthGate({
  mode = 'sign-in',
  onSwitchMode,
  onBackHome,
  onTryDemo,
  demoLoading,
  demoError,
}) {
  const { clerkEnabled, clerkLoadError, retryClerkLoad, devUsers, signInDevLocal } = useAuthBridge()
  const isSignUp = mode === 'sign-up'

  return (
    <div className="min-h-screen br-pastel-canvas text-[#302B46] flex flex-col">
      <header className="bg-white/80 backdrop-blur-md border-b border-[#EAE4F2]">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#777087] hover:text-[#302B46] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </button>
          <BrandLogo />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="max-w-5xl w-full grid lg:grid-cols-[1fr_430px] gap-10 lg:gap-14 items-center">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="space-y-2.5">
              <h1 className="text-3xl font-bold tracking-tight text-[#302B46]">
                {isSignUp ? 'Create your BriefReady workspace' : 'Sign in to BriefReady'}
              </h1>
              <p className="text-base text-[#5A536C] leading-relaxed max-w-[46ch]">
                Keep every client request, clarification answer, project brief, and checklist
                organized inside your own private workspace.
              </p>
            </div>

            <ul className="space-y-3 text-sm text-[#302B46]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#348A67] mt-0.5 shrink-0" />
                <span>Every requirement stays linked verbatim to the client&apos;s request.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#348A67] mt-0.5 shrink-0" />
                <span>Flag vague terms, contradictions, and missing details early.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#254A7C] mt-0.5 shrink-0" />
                <span>Strict owner isolation ensures no one else can view your briefs.</span>
              </li>
            </ul>

            {/* Prominent Judge Demo Callout (Lavender Card) */}
            <div className="rounded-3xl border border-[#DCCCF5] bg-gradient-to-br from-[#F4EFFC] via-white to-[#FDF0F5] p-6 space-y-3 shadow-card">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4A317A]">
                <Sparkles className="h-4 w-4 text-[#6B4CB0]" />
                Just evaluating BriefReady?
              </div>
              <p className="text-xs sm:text-sm text-[#594A78] leading-relaxed">
                Explore a pre-populated sample workspace right away — no sign-up or password required.
                Demo mode is read-only and completely separate from real accounts.
              </p>
              {demoError && (
                <p role="alert" className="text-xs font-semibold text-[#7D2949]">
                  {demoError}
                </p>
              )}
              <button
                type="button"
                onClick={onTryDemo}
                disabled={demoLoading}
                className="br-btn-demo w-full sm:w-auto"
              >
                {demoLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Try Demo — Explore BriefReady
              </button>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="space-y-4">
            <div className="flex rounded-full border border-[#EAE4F2] bg-white p-1.5 shadow-card">
              <button
                type="button"
                onClick={() => onSwitchMode('sign-in')}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                  !isSignUp
                    ? 'bg-[#302B46] text-white'
                    : 'text-[#777087] hover:text-[#302B46]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('sign-up')}
                className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                  isSignUp
                    ? 'bg-[#302B46] text-white'
                    : 'text-[#777087] hover:text-[#302B46]'
                }`}
              >
                Create account
              </button>
            </div>

            {clerkEnabled ? (
              clerkLoadError ? (
                <div className="br-card rounded-3xl p-6 space-y-4">
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] p-3.5 text-xs text-[#7D2949] leading-relaxed">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#C95C84]" />
                    <div>
                      <p className="font-semibold">Sign-in temporarily unavailable</p>
                      <p className="mt-1">{clerkLoadError}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {retryClerkLoad && (
                      <button
                        type="button"
                        onClick={retryClerkLoad}
                        className="br-btn-primary text-xs px-4 py-2"
                      >
                        Retry sign-in
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onTryDemo}
                      disabled={demoLoading}
                      className="br-btn-demo text-xs px-4 py-2"
                    >
                      {demoLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Try Demo
                    </button>
                  </div>
                </div>
              ) : (
              <div className="flex justify-center">
                {isSignUp ? (
                  <SignUp
                    appearance={{
                      variables: {
                        colorPrimary: '#302B46',
                        colorBackground: '#FFFFFF',
                        colorText: '#302B46',
                        borderRadius: '1rem',
                      },
                    }}
                  />
                ) : (
                  <SignIn
                    appearance={{
                      variables: {
                        colorPrimary: '#302B46',
                        colorBackground: '#FFFFFF',
                        colorText: '#302B46',
                        borderRadius: '1rem',
                      },
                    }}
                  />
                )}
              </div>
              )
            ) : clerkLoadError ? (
              <div className="br-card rounded-3xl p-6 space-y-4">
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#F0B4CA] bg-[#FDF0F5] p-3.5 text-xs text-[#7D2949] leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#C95C84]" />
                  <div>
                    <p className="font-semibold">Sign-in temporarily unavailable</p>
                    <p className="mt-1">{clerkLoadError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo text-xs px-4 py-2"
                >
                  {demoLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Try Demo
                </button>
              </div>
            ) : (
              <div className="br-card rounded-3xl p-6 space-y-5">
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#F7C5AE] bg-[#FFF1EA] p-3.5 text-xs text-[#7C3A20] leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#D97A52]" />
                  <div>
                    <p className="font-semibold">Clerk keys not configured in this local environment</p>
                    <p className="mt-1">
                      Add <code className="font-mono text-[11px]">VITE_CLERK_PUBLISHABLE_KEY</code>{' '}
                      and backend <code className="font-mono text-[11px]">CLERK_*</code> settings to
                      enable email, password recovery, and social login.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-sm font-bold text-[#302B46]">
                    Continue in local development workspace
                  </p>
                  <p className="text-xs text-[#777087]">
                    Choose a local owner account below to test multi-user isolation without Clerk keys.
                    This option is disabled automatically in production.
                  </p>
                  <div className="space-y-2 pt-1">
                    {(devUsers || []).map((acct, i) => (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => signInDevLocal(acct.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[#EAE4F2] bg-[#FAF8FC] hover:bg-[#FDF0F5] hover:border-[#F4BBD0] px-4 py-3 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                              i === 0
                                ? 'bg-[#D8E5FA] text-[#254A7C]'
                                : 'bg-[#F4BBD0] text-[#611D38]'
                            }`}
                          >
                            {acct.name
                              .split(' ')
                              .map((p) => p[0])
                              .join('')
                              .slice(0, 2)}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#302B46] truncate">
                              {acct.name}
                            </div>
                            <div className="text-xs text-[#777087] truncate">{acct.email}</div>
                          </div>
                        </div>
                        <span className="rounded-full bg-[#DCCCF5] px-3 py-1 text-xs font-bold text-[#302B46] shrink-0">
                          Enter
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
