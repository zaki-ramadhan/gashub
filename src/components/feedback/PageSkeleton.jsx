export function SectionSkeleton({ rows = 4, minHeightClass = 'min-h-[300px]', showToolbar = false }) {
  return (
    <div
      aria-busy="true"
      className={`${minHeightClass} flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 animate-pulse`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {showToolbar ? (
          <>
            <div className="h-10 w-full sm:w-72 rounded-lg bg-zinc-200" />
            <div className="h-10 w-44 rounded-lg bg-zinc-200" />
          </>
        ) : (
          <div className="h-5 w-48 rounded bg-zinc-200" />
        )}
      </div>

      <div className="mt-1 flex flex-col divide-y divide-zinc-100">
        <div className="grid grid-cols-4 gap-3 pb-2.5">
          <div className="h-4 w-20 rounded bg-zinc-200" />
          <div className="h-4 w-24 rounded bg-zinc-200" />
          <div className="h-4 w-16 rounded bg-zinc-200" />
          <div className="h-4 w-20 rounded bg-zinc-200" />
        </div>
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="grid grid-cols-4 gap-3 py-3">
            <div className="h-4 w-24 rounded bg-zinc-100" />
            <div className="h-4 w-28 rounded bg-zinc-100" />
            <div className="h-4 w-20 rounded bg-zinc-100" />
            <div className="h-4 w-24 rounded bg-zinc-100" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function DashboardContentSkeleton() {
  return (
    <div className="flex flex-col gap-4 animate-pulse" aria-busy="true" aria-label="Memuat dasbor">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="h-4 w-28 rounded bg-zinc-200" />
          <div className="h-10 w-full sm:w-48 rounded-lg border border-zinc-200 bg-white" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="min-h-[124px] flex flex-col justify-between rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="h-4 w-32 rounded bg-zinc-200" />
              <div className="h-6 w-36 rounded bg-zinc-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <div className="h-10 w-36 rounded-lg bg-zinc-300" />
        <div className="h-10 w-40 rounded-lg bg-zinc-200" />
        <div className="h-10 w-28 rounded-lg bg-zinc-200" />
      </div>

      <SectionSkeleton rows={4} minHeightClass="min-h-[300px]" />
    </div>
  )
}

export function AuthSkeleton() {
  return (
    <main
      className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8"
      aria-busy="true"
      aria-label="Memuat halaman masuk"
    >
      <div className="w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-5 animate-pulse">
        <div className="mb-3 h-11 w-11 rounded-lg bg-zinc-200" />
        <div className="h-5 w-36 rounded bg-zinc-200" />
        <div className="mt-3 h-4 w-full rounded bg-zinc-100" />
        <div className="mt-1.5 h-4 w-4/5 rounded bg-zinc-100" />
        <div className="mt-5 h-10 w-full rounded-lg bg-zinc-200" />
      </div>
    </main>
  )
}

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-100 animate-pulse" aria-busy="true" aria-label="Memuat halaman">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-col gap-1.5">
            <div className="h-5 w-20 rounded bg-zinc-200" />
            <div className="h-4 w-64 rounded bg-zinc-100" />
          </div>
          <div className="h-10 w-24 rounded-lg bg-zinc-200" />
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-10 w-28 rounded-lg bg-zinc-300" />
          <div className="h-10 w-32 rounded-lg bg-zinc-200" />
          <div className="h-10 w-36 rounded-lg bg-zinc-200" />
        </div>
        <DashboardContentSkeleton />
      </main>
    </div>
  )
}
