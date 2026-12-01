export default function DashboardLoading() {
  return (
    <div className="p-6 md:p-8 space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-7 w-24 bg-border rounded-lg" />
          <div className="h-4 w-40 bg-border rounded" />
        </div>
        <div className="flex gap-3">
          <div className="h-8 w-28 bg-border rounded-lg" />
          <div className="h-8 w-32 bg-border rounded-lg" />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-bg-white rounded-xl border border-border p-4 space-y-2">
            <div className="h-3 w-20 bg-border rounded" />
            <div className="h-7 w-12 bg-border rounded" />
          </div>
        ))}
      </div>

      {/* Corpo */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 bg-bg-white rounded-xl border border-border">
          <div className="px-5 py-4 border-b border-border flex justify-between">
            <div className="h-4 w-20 bg-border rounded" />
            <div className="h-7 w-24 bg-border rounded-lg" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="px-5 py-3 flex gap-4">
                <div className="h-4 flex-1 bg-border rounded" />
                <div className="h-4 w-20 bg-border rounded" />
                <div className="h-4 w-16 bg-border rounded" />
                <div className="h-4 w-20 bg-border rounded" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-bg-white rounded-xl border border-border">
          <div className="px-5 py-4 border-b border-border">
            <div className="h-4 w-36 bg-border rounded" />
          </div>
          <div className="divide-y divide-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="px-5 py-3 flex gap-3">
                <div className="h-4 flex-1 bg-border rounded" />
                <div className="h-4 w-16 bg-border rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
