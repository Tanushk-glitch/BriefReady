import { SignIn } from '@clerk/clerk-react'
import { CheckCircle2, AlertTriangle, FileQuestion } from 'lucide-react'
import BrandLogo from './BrandLogo'

export default function AuthGate() {
  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100 flex flex-col lg:flex-row items-center justify-center p-6 gap-10">
      <div className="max-w-md space-y-6">
        <BrandLogo />
        <div className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Turn messy client requests into evidence-backed briefs.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Every requirement maps verbatim to the client&apos;s words. Flag vague terms, surface
            contradictions, and send prioritized clarification questions before committing scope.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Exact source-quote grounding with zero hallucinated requirements</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Dynamic contradiction &amp; vague-term risk engine</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <FileQuestion className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Owner-isolated MongoDB workspace with PDF &amp; Markdown export</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#1E293B] bg-[#0F172A] p-2 shadow-2xl">
        <SignIn
          appearance={{
            variables: {
              colorBackground: '#0F172A',
              colorText: '#F1F5F9',
              colorPrimary: '#38BDF8',
              colorInputBackground: '#0B1220',
              colorInputText: '#F1F5F9',
            },
          }}
        />
      </div>
    </div>
  )
}
