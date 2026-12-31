import { useEffect, useState } from 'react'
import { CheckCircle2, Database, ShieldCheck, Sparkles } from 'lucide-react'
import PipelineTelemetry from './PipelineTelemetry'
import { useAuthBridge } from '../hooks/useAuthContext'

export default function SettingsView({ api, onSignOut }) {
  const { user, clerkEnabled, isDemo, devUsers, switchDevUser } = useAuthBridge()
  const [health, setHealth] = useState(null)
  const [pipeline, setPipeline] = useState(null)

  useEffect(() => {
    let active = true
    Promise.all([
      api.getHealth().catch(() => null),
      api.getPipelineStatus().catch(() => null),
    ]).then(([h, p]) => {
      if (!active) return
      setHealth(h)
      setPipeline(p)
    })
    return () => {
      active = false
    }
  }, [api])

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-5 br-fade-in">
      <div className="space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F9F9F9]">Settings</h1>
        <p className="text-xs sm:text-sm text-[#A7A7A7]">
          Your account details and current workspace environment status.
        </p>
      </div>

      {/* Account Card */}
      <section className="br-glass p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-[#F9F9F9]">Account &amp; session</h2>
            <p className="text-xs sm:text-sm text-[#A7A7A7]">
              Signed in as <strong className="text-[#F9F9F9]">{user?.name}</strong>
              {user?.email ? (
                <span className="font-mono text-xs text-[#646464]"> ({user.email})</span>
              ) : null}
            </p>
          </div>
          {isDemo && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9C3AB]/30 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#D9C3AB]">
              <Sparkles className="h-3 w-3 text-[#E85002]" />
              DEMO MODE
            </span>
          )}
        </div>

        {!clerkEnabled && !isDemo && devUsers && (
          <div className="pt-3 border-t border-[#333333] space-y-2">
            <label htmlFor="dev-switcher" className="block text-xs font-semibold text-[#A7A7A7]">
              Switch local development owner account
            </label>
            <select
              id="dev-switcher"
              value={user?.id}
              onChange={(e) => switchDevUser(e.target.value)}
              className="br-input max-w-sm bg-[#0A0A0A]"
            >
              {devUsers.map((u) => (
                <option key={u.id} value={u.id} className="bg-[#0A0A0A] text-[#F9F9F9]">
                  {u.name} — {u.email}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-1">
          <button type="button" onClick={onSignOut} className="br-btn-secondary text-xs">
            {isDemo ? 'Exit demo & sign in' : 'Sign out'}
          </button>
        </div>
      </section>

      {/* Runtime Environment Status */}
      <section className="br-glass p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#F9F9F9]">Workspace services</h2>
        <div className="divide-y divide-[#333333] text-xs sm:text-sm">
          <div className="py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[#A7A7A7]">
              <Database className="h-4 w-4 text-[#E85002]" />
              <span>Database storage</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#F9F9F9]">
              {health?.database_mode === 'mongodb'
                ? 'mongodb (persistent)'
                : 'in-memory fallback'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[#A7A7A7]">
              <ShieldCheck className="h-4 w-4 text-[#D9C3AB]" />
              <span>Authentication mode</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#F9F9F9]">
              {isDemo
                ? 'demo_session (read-only)'
                : health?.clerk_configured
                  ? 'clerk_rs256_jwt'
                  : 'dev_fallback'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[#A7A7A7]">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Analysis engine</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#F9F9F9]">
              {health?.llm_configured
                ? `${health.llm_provider} + grounding`
                : 'heuristic_grounding_v1'}
            </span>
          </div>
        </div>

        <PipelineTelemetry pipelineStatus={pipeline} />
      </section>
    </div>
  )
}
