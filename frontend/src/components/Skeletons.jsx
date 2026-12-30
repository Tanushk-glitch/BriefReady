export function DashboardSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8 animate-pulse" aria-busy="true">
      <div className="space-y-2.5">
        <div className="h-8 w-64 rounded-xl bg-white/80" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-white/70" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white/85 border border-[#EAE4F2]" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-48 rounded-2xl bg-white/85 border border-[#EAE4F2]" />
        ))}
      </div>
    </div>
  )
}

export function ProjectSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-pulse" aria-busy="true">
      <div className="h-6 w-40 rounded-lg bg-white/80" />
      <div className="h-10 w-80 max-w-full rounded-xl bg-white/85" />
      <div className="h-14 w-full rounded-2xl bg-white/85 border border-[#EAE4F2]" />
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="h-72 rounded-2xl bg-white/85 border border-[#EAE4F2]" />
        <div className="h-72 rounded-2xl bg-white/85 border border-[#EAE4F2]" />
      </div>
    </div>
  )
}
