import { Activity, Cpu, Database, ShieldCheck } from 'lucide-react'

const STAGE_ICONS = {
  bert_classifier: Cpu,
  rag_retriever: Database,
  grounding_validator: ShieldCheck,
}

const MODE_BADGE = {
  live: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  fallback: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  skipped: 'bg-slate-700/50 text-slate-400 border-slate-600/40',
  error: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
}

export default function PipelineTelemetry({ telemetry, pipelineStatus }) {
  const stages = telemetry?.stages || pipelineStatus?.stages || []

  return (
    <div className="rounded-lg bg-[#0B1220] border border-[#1E293B] p-2.5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          <Activity className="h-3 w-3 text-sky-400" />
          Agent Pipeline
        </div>
        {telemetry?.total_latency_ms != null ? (
          <span className="font-mono text-[10px] text-slate-400">
            {telemetry.total_latency_ms}ms
          </span>
        ) : (
          <span className="text-[10px] text-slate-500">
            {pipelineStatus?.database_mode === 'mongodb' ? 'MongoDB' : 'Local Store'}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        {stages.map((s) => {
          const Icon = STAGE_ICONS[s.stage] || Activity
          const badgeClass = MODE_BADGE[s.mode] || MODE_BADGE.fallback
          return (
            <div
              key={s.stage}
              title={s.detail || s.model || ''}
              className="flex items-center justify-between gap-2 text-[11px]"
            >
              <div className="flex items-center gap-1.5 min-w-0 text-slate-300">
                <Icon className="h-3 w-3 shrink-0 text-slate-500" />
                <span className="truncate">{s.label}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {typeof s.latency_ms === 'number' && s.latency_ms > 0 && (
                  <span className="font-mono text-[9.5px] text-slate-500">
                    {s.latency_ms}ms
                  </span>
                )}
                <span
                  className={`rounded border px-1.5 py-0.2 text-[9px] font-semibold uppercase tracking-wide ${badgeClass}`}
                >
                  {s.mode === 'fallback' ? 'Mock/FB' : s.mode}
                </span>
              </div>
            </div>
          )
        })}
        {stages.length === 0 && (
          <p className="text-[11px] text-slate-500">Connecting to pipeline telemetry…</p>
        )}
      </div>
    </div>
  )
}
