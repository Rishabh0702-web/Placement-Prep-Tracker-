import { cn } from '@/lib/utils'

export function Badge({ children, variant = 'default', className, ...props }) {
  const variants = {
    default: 'bg-rose-500/20 text-rose-500 border-rose-500/30',
    DSA: 'bg-rose-500/20 text-rose-500 border-rose-500/30',
    Aptitude: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    CoreCS: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    CompanyResearch: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    pending: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
    completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    skipped: 'bg-red-500/20 text-red-400 border-red-500/30',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
        variants[variant] || variants.default,
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
