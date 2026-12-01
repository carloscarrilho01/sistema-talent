export default function IndicacoesLoading() {
  return (
    <div className="p-4 md:p-8 space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-28 bg-border rounded-lg" />
          <div className="h-4 w-20 bg-border rounded" />
        </div>
        <div className="h-9 w-32 bg-border rounded-lg" />
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-7 w-16 bg-border rounded-lg flex-shrink-0" />
        ))}
      </div>

      {/* Lista */}
      <div className="bg-bg-white rounded-2xl border border-border divide-y divide-border">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <div className="w-9 h-9 rounded-xl bg-border flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 bg-border rounded" />
              <div className="h-3 w-32 bg-border rounded" />
            </div>
            <div className="h-4 w-20 bg-border rounded" />
          </div>
        ))}
      </div>
    </div>
  )
}
