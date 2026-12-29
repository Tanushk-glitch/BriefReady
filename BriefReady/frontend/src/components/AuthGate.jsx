import { SignIn } from '@clerk/clerk-react'
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react'
import BrandLogo from './BrandLogo'

export default function AuthGate() {
  return (
    <div className="min-h-screen bg-[#0C0B0E] text-[#F5F3EF] flex flex-col lg:flex-row items-center justify-center p-6 gap-12">
      <div className="max-w-md space-y-6">
        <BrandLogo />
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold tracking-tight text-[#F5F3EF]">
            Turn messy client requests into evidence-backed briefs.
          </h1>
          <p className="text-xs text-[#9E99A8] leading-relaxed">
            Every requirement maps verbatim to the client&apos;s words. Flag vague terms, surface
            contradictions, and send prioritized clarification questions before committing scope.
          </p>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#24212C]">
          <div className="flex items-center gap-2.5 text-xs text-[#F5F3EF]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
            <span>Exact source-quote grounding with zero hallucinated requirements</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#F5F3EF]">
            <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
            <span>Dynamic contradiction &amp; vague-term risk engine</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#F5F3EF]">
            <AlertCircle className="h-3.5 w-3.5 text-[#E07A5F] shrink-0" />
            <span>Owner-isolated workspace with PDF &amp; Markdown export</span>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[#24212C] bg-[#131217] p-2">
        <SignIn
          appearance={{
            variables: {
              colorBackground: '#131217',
              colorText: '#F5F3EF',
              colorPrimary: '#E07A5F',
              colorInputBackground: '#0C0B0E',
              colorInputText: '#F5F3EF',
            },
          }}
        />
      </div>
    </div>
  )
}
