export function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6 animate-pulse" aria-busy="true">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-xl bg-white/[0.06]" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-white/[0.04]" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-white/[0.04] border border-white/10" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-3.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-44 rounded-2xl bg-white/[0.04] border border-white/10" />
        ))}
      </div>
    </div>
  )
}

export function ProjectSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5 animate-pulse" aria-busy="true">
      <div className="h-5 w-36 rounded-lg bg-white/[0.06]" />
      <div className="h-8 w-72 max-w-full rounded-xl bg-white/[0.06]" />
      <div className="h-12 w-full rounded-2xl bg-white/[0.04] border border-white/10" />
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="h-72 rounded-2xl bg-white/[0.04] border border-white/10" />
        <div className="h-72 rounded-2xl bg-white/[0.04] border border-white/10" />
      </div>
    </div>
  )
}
