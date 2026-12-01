export default function ExtratoLoading() {
  return (
    <div className="p-4 md:p-8 space-y-6 animate-pulse">
      {/* Header */}
      <div className="space-y-2">
        <div className="h-6 w-44 bg-border rounded-lg" />
        <div className="h-4 w-56 bg-border rounded" />
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-bg-white rounded-2xl border border-border p-4 space-y-2 text-center">
            <div className="h-3 w-14 bg-border rounded mx-auto" />
            <div className="h-5 w-20 bg-border rounded mx-auto" />
          </div>
        ))}
      </div>

      {/* Lista */}
      <div className="bg-bg-white rounded-2xl border border-border divide-y divide-border">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="px-5 py-4 flex items-center gap-4">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 bg-border rounded" />
              <div className="h-3 w-24 bg-border rounded" />
            </div>
            <div className="h-4 w-20 bg-border rounded" />
            <div className="h-6 w-16 bg-border rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
