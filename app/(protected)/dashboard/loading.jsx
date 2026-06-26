import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar skeleton */}
      <div className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-slate-200 p-5 space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-24" />
        <div className="space-y-2 pt-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}
        </div>
      </div>

      {/* Main content skeleton */}
      <main className="ml-60 flex-1 p-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <Skeleton className="h-8 w-48" />

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>

          {/* Roadmap cards */}
          <div>
            <Skeleton className="h-6 w-40 mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
            </div>
          </div>

          {/* Chart */}
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </main>
    </div>
  )
}
