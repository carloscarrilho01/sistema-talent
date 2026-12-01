export default function ConfiguracoesLoading() {
  return (
    <div className="p-4 md:p-8 space-y-6 animate-pulse">
      <div className="h-6 w-32 bg-border rounded-lg" />
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="bg-bg-white rounded-2xl border border-border p-5 space-y-4">
          <div className="h-4 w-28 bg-border rounded" />
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="h-10 w-full bg-border rounded-lg" />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
