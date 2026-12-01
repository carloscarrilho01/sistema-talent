export default function DetalheIndicacaoLoading() {
  return (
    <div className="p-4 md:p-8 max-w-3xl space-y-6 animate-pulse">
      {/* Back + header */}
      <div className="space-y-4">
        <div className="h-4 w-24 bg-border rounded" />
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="h-6 w-56 bg-border rounded-lg" />
            <div className="h-4 w-72 bg-border rounded" />
          </div>
          <div className="h-6 w-20 bg-border rounded-full" />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-5">
        {/* Coluna principal */}
        <div className="md:col-span-3 space-y-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
              <div className="h-4 w-24 bg-border rounded" />
              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, j) => (
                  <div key={j} className="space-y-1.5">
                    <div className="h-3 w-16 bg-border rounded" />
                    <div className="h-4 w-28 bg-border rounded" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Coluna lateral */}
        <div className="md:col-span-2 space-y-4">
          <div className="bg-bg-white rounded-2xl border border-border p-5 space-y-3">
            <div className="h-4 w-32 bg-border rounded" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-9 w-full bg-border rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
