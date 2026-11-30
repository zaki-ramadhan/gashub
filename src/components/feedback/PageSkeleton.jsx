export function PageSkeleton({ rows = 4 }) {
  return (
    <div className="flex flex-col gap-3 animate-pulse" aria-busy="true" aria-label="Memuat data">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="h-20 rounded-lg bg-zinc-200" />
        <div className="h-20 rounded-lg bg-zinc-200" />
        <div className="h-20 rounded-lg bg-zinc-200" />
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white p-3 flex flex-col gap-2">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-10 rounded-md bg-zinc-100" />
        ))}
      </div>
    </div>
  )
}

