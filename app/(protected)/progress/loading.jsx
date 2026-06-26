import { Skeleton } from '@/components/ui/skeleton'

export default function ProgressLoading() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-slate-200 p-5 space-y-4">
        <Skeleton className="h-8 w-32" />
        {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-xl" />)}
      </div>
      <main className="ml-60 flex-1 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </main>
    </div>
  )
}
