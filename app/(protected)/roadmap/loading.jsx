import { Skeleton } from '@/components/ui/skeleton'

export default function RoadmapLoading() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-slate-200 p-5 space-y-4">
        <Skeleton className="h-8 w-32" />
        {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}
      </div>
      <main className="ml-60 flex-1 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">
            {Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-20 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array(9).fill(0).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
          </div>
        </div>
      </main>
    </div>
  )
}
