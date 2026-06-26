import { cn } from '@/lib/utils'

export function Progress({ value = 0, className, color = 'blue', ...props }) {
  const colors = {
    blue: 'bg-rose-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    purple: 'bg-purple-500',
    red: 'bg-red-500',
  }

  return (
    <div
      className={cn('w-full bg-slate-700 rounded-full overflow-hidden', className)}
      {...props}
    >
      <div
        className={cn(
          'h-full rounded-full transition-all duration-500 ease-out',
          colors[color] || colors.blue
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}
