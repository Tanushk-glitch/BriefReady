import { Activity, Cpu, Database, GitBranch, ShieldCheck } from 'lucide-react'

const STAGE_ICONS = {
  bert_classifier: Cpu,
  rag_retriever: Database,
  grounding_validator: ShieldCheck,
}

const MODE_BADGE = {
  live: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  fallback: 'bg-amber-500/15 text-amber-200 border-amber-500/30',
  skipped: 'bg-white/[0.05] text-[#646464] border-[#333333]',
  error: 'bg-rose-500/15 text-rose-200 border-rose-500/30',
}

export default function PipelineTelemetry({ telemetry, pipelineStatus, repoContext, compact = false }) {
  const stages = telemetry?.stages || pipelineStatus?.stages || []
  const effectiveRepo = repoContext || telemetry?.repo_context || null

  const repoStatusBadge =
    effectiveRepo?.status === 'linked'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : effectiveRepo?.status === 'unreachable' || effectiveRepo?.status === 'invalid'
        ? 'bg-amber-500/15 text-amber-200 border-amber-500/30'
        : 'bg-white/[0.05] text-[#646464] border-[#333333]'

  const repoStatusText =
    effectiveRepo?.status === 'linked'
      ? `Linked (${effectiveRepo.repo_slug})`
      : effectiveRepo?.status === 'unreachable'
        ? 'Unreachable'
        : effectiveRepo?.status === 'invalid'
          ? 'Invalid URL'
          : 'Not attached'

  return (
    <div className={`br-glass-inner ${compact ? 'p-2.5' : 'p-4'}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A7A7A7]">
          <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#C10801] via-[#E85002] to-[#D9C3AB]" />
          Agent Pipeline
        </div>
        {telemetry?.total_latency_ms != null ? (
          <span className="font-mono text-[10px] text-[#D9C3AB]">
            {telemetry.total_latency_ms}ms
          </span>
        ) : (
          <span className="font-mono text-[10px] text-[#646464]">
            {pipelineStatus?.database_mode === 'mongodb' ? 'mongodb' : 'memory'}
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
              <div className="flex items-center gap-1.5 min-w-0 text-[#A7A7A7]">
                <Icon className="h-3 w-3 shrink-0 text-[#646464]" />
                <span className="truncate font-mono text-[10.5px]">{s.label}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {typeof s.latency_ms === 'number' && s.latency_ms > 0 && (
                  <span className="font-mono text-[9.5px] text-[#646464]">
                    {s.latency_ms}ms
                  </span>
                )}
                <span
                  className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wide ${badgeClass}`}
                >
                  {s.mode === 'fallback' ? 'fb' : s.mode}
                </span>
              </div>
            </div>
          )
        })}

        {/* Repo Grounding Context Stage */}
        <div
          title={effectiveRepo?.status_detail || 'No reference repository attached'}
          className="flex items-center justify-between gap-2 pt-1 mt-1 border-t border-[#333333]/80 text-[11px]"
        >
          <div className="flex items-center gap-1.5 min-w-0 text-[#A7A7A7]">
            <GitBranch className="h-3 w-3 shrink-0 text-[#E85002]" />
            <span className="truncate font-mono text-[10.5px]">Repo Context</span>
          </div>
          <span
            className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold truncate max-w-[130px] ${repoStatusBadge}`}
          >
            {repoStatusText}
          </span>
        </div>

        {stages.length === 0 && (
          <p className="font-mono text-[10.5px] text-[#646464]">
            Connecting to pipeline telemetry…
          </p>
        )}
      </div>
    </div>
  )
}
