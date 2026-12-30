import { useEffect, useState } from 'react'
import { CheckCircle2, Database, ShieldCheck, Sparkles } from 'lucide-react'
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
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 space-y-6 br-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#302B46]">Settings</h1>
        <p className="text-sm text-[#777087]">
          Your account details and current workspace environment status.
        </p>
      </div>

      {/* Account Card */}
      <section className="br-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-[#302B46]">Account &amp; session</h2>
            <p className="text-sm text-[#777087]">
              Signed in as <strong className="text-[#302B46]">{user?.name}</strong>
              {user?.email ? ` (${user.email})` : ''}
            </p>
          </div>
          {isDemo && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCCCF5] bg-[#F4EFFC] px-3 py-1 text-xs font-bold text-[#4A317A]">
              <Sparkles className="h-3.5 w-3.5 text-[#6B4CB0]" />
              DEMO MODE
            </span>
          )}
        </div>

        {!clerkEnabled && !isDemo && devUsers && (
          <div className="pt-3 border-t border-[#EAE4F2] space-y-2">
            <label htmlFor="dev-switcher" className="block text-xs font-semibold text-[#777087]">
              Switch local development owner account
            </label>
            <select
              id="dev-switcher"
              value={user?.id}
              onChange={(e) => switchDevUser(e.target.value)}
              className="br-input max-w-sm"
            >
              {devUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.email}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-2">
          <button type="button" onClick={onSignOut} className="br-btn-secondary">
            {isDemo ? 'Exit demo & sign in' : 'Sign out'}
          </button>
        </div>
      </section>

      {/* Runtime Environment Status */}
      <section className="br-card rounded-3xl p-6 space-y-4">
        <h2 className="text-base font-bold text-[#302B46]">Workspace services</h2>
        <div className="divide-y divide-[#EAE4F2] text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[#5A536C]">
              <Database className="h-4 w-4 text-[#254A7C]" />
              <span>Database storage</span>
            </div>
            <span className="font-semibold text-[#302B46]">
              {health?.database_mode === 'mongodb'
                ? 'MongoDB (persistent)'
                : 'In-memory fallback (resets on restart)'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[#5A536C]">
              <ShieldCheck className="h-4 w-4 text-[#254A7C]" />
              <span>Authentication mode</span>
            </div>
            <span className="font-semibold text-[#302B46]">
              {isDemo
                ? 'Signed demo session (read-only)'
                : health?.clerk_configured
                  ? 'Clerk JWT verification'
                  : 'Local dev fallback'}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-[#5A536C]">
              <CheckCircle2 className="h-4 w-4 text-[#348A67]" />
              <span>Analysis engine</span>
            </div>
            <span className="font-semibold text-[#302B46]">
              {health?.llm_configured
                ? `${health.llm_provider} + grounding`
                : 'Deterministic evidence analyzer'}
            </span>
          </div>
        </div>

        {pipeline?.stages && (
          <div className="pt-3 border-t border-[#EAE4F2] space-y-2.5">
            <p className="text-xs font-semibold text-[#777087]">Pipeline stages (AI)</p>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {pipeline.stages.map((s) => (
                <div
                  key={s.stage}
                  className="rounded-2xl border border-[#DCCCF5] bg-[#F4EFFC] p-3.5 text-xs space-y-1"
                >
                  <div className="font-bold text-[#302B46]">{s.label}</div>
                  <div className="text-[#4A317A] font-medium capitalize">Mode: {s.mode}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
