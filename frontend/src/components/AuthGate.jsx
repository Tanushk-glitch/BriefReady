import { SignIn, SignUp } from '@clerk/react'
import { ArrowLeft, CheckCircle2, Info, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import BrandLogo from './BrandLogo'
import AmbientMeshBackground from './AmbientMeshBackground'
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
    <div className="relative min-h-screen br-dark-canvas text-[#FFE2D2] flex flex-col">
      <AmbientMeshBackground />
      <header className="relative z-10 bg-[#1A0C12]/45 backdrop-blur-2xl border-b border-[#FFE2D2]/[0.14]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#FFE2D2]/70 hover:text-[#FFE2D2] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </button>
          <BrandLogo />
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="max-w-5xl w-full grid lg:grid-cols-[1fr_420px] gap-8 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-[#FFE2D2]">
                {isSignUp ? 'Create your BriefReady workspace' : 'Sign in to BriefReady'}
              </h1>
              <p className="text-sm sm:text-base text-[#FFE2D2]/75 leading-relaxed max-w-[46ch]">
                Keep every client request, clarification answer, project brief, and checklist
                organized inside your own private workspace.
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-[#FFE2D2]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>Every requirement stays linked verbatim to the client&apos;s request.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <span>Flag vague terms, contradictions, and missing details early.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#FF9B77] mt-0.5 shrink-0" />
                <span>Strict owner isolation ensures no one else can view your briefs.</span>
              </li>
            </ul>

            {/* Judge Demo Callout */}
            <div className="br-glass p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF9B77]">
                <Sparkles className="h-3.5 w-3.5 text-[#F15A3A]" />
                Evaluating BriefReady?
              </div>
              <p className="text-xs sm:text-sm text-[#FFE2D2]/75 leading-relaxed">
                Explore a pre-populated sample workspace right away — no sign-up or password required.
                Demo mode is read-only and isolated from real accounts.
              </p>
              {demoError && (
                <p role="alert" className="text-xs font-semibold text-rose-300">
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
                  <Loader2 className="h-4 w-4 animate-spin text-[#F15A3A]" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#F15A3A]" />
                )}
                Try Demo — Explore BriefReady
              </button>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="space-y-3.5">
            <div className="br-glass-inner flex rounded-full p-1">
              <button
                type="button"
                onClick={() => onSwitchMode('sign-in')}
                className={`flex-1 rounded-full py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  !isSignUp
                    ? 'bg-[#F15A3A] text-[#FFFFFF]'
                    : 'text-[#FFE2D2]/70 hover:text-[#FFE2D2]'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onSwitchMode('sign-up')}
                className={`flex-1 rounded-full py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  isSignUp
                    ? 'bg-[#F15A3A] text-[#FFFFFF]'
                    : 'text-[#FFE2D2]/70 hover:text-[#FFE2D2]'
                }`}
              >
                Create account
              </button>
            </div>

            {clerkEnabled ? (
              clerkLoadError ? (
                <div className="br-glass p-6 space-y-4">
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                    <div>
                      <p className="font-semibold">Sign-in temporarily unavailable</p>
                      <p className="mt-1 text-rose-200/80">{clerkLoadError}</p>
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
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F15A3A]" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#F15A3A]" />
                      )}
                      Try Demo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  {isSignUp ? <SignUp /> : <SignIn />}
                </div>
              )
            ) : clerkLoadError ? (
              <div className="br-glass p-6 space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <p className="font-semibold">Sign-in temporarily unavailable</p>
                    <p className="mt-1 text-rose-200/80">{clerkLoadError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onTryDemo}
                  disabled={demoLoading}
                  className="br-btn-demo text-xs px-4 py-2"
                >
                  {demoLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F15A3A]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#F15A3A]" />
                  )}
                  Try Demo
                </button>
              </div>
            ) : (
              <div className="br-glass p-5 space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed">
                  <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                  <div>
                    <p className="font-semibold">Clerk keys not configured in this local environment</p>
                    <p className="mt-1 text-amber-200/80">
                      Add <code className="font-mono text-[11px] text-[#FFE2D2]">VITE_CLERK_PUBLISHABLE_KEY</code>{' '}
                      and backend <code className="font-mono text-[11px] text-[#FFE2D2]">CLERK_*</code> settings to
                      enable email, password recovery, and social login.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[#FFE2D2]">
                    Continue in local development workspace
                  </p>
                  <p className="text-xs text-[#FFE2D2]/70">
                    Choose a local owner account below to test multi-user isolation without Clerk keys.
                    This option is disabled automatically in production.
                  </p>
                  <div className="space-y-2 pt-1">
                    {(devUsers || []).map((acct, i) => (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => signInDevLocal(acct.id)}
                        className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#FFE2D2]/15 bg-[#FFE2D2]/[0.05] hover:bg-[#FFE2D2]/[0.10] hover:border-[#F15A3A]/60 px-3.5 py-2.5 text-left transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                              i === 0
                                ? 'bg-[#F15A3A]/20 text-[#FF9B77] border border-[#F15A3A]/40'
                                : 'bg-[#FFE2D2]/10 text-[#FFE2D2] border border-[#FFE2D2]/20'
                            }`}
                          >
                            {acct.name
                              .split(' ')
                              .map((p) => p[0])
                              .join('')
                              .slice(0, 2)}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#FFE2D2] truncate">
                              {acct.name}
                            </div>
                            <div className="text-xs text-[#FFE2D2]/55 truncate font-mono">
                              {acct.email}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-full bg-[#F15A3A] px-3 py-1 text-xs font-semibold text-[#FFFFFF] shrink-0">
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
