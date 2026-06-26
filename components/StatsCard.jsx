import { cn } from '@/lib/utils'

export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'blue', trend }) {
  const colors = {
    blue: { bg: 'bg-rose-500/10', icon: 'text-rose-500', border: 'border-rose-500/20' },
    emerald: { bg: 'bg-emerald-500/10', icon: 'text-emerald-400', border: 'border-emerald-500/20' },
    amber: { bg: 'bg-amber-500/10', icon: 'text-amber-400', border: 'border-amber-500/20' },
    purple: { bg: 'bg-purple-500/10', icon: 'text-purple-400', border: 'border-purple-500/20' },
    red: { bg: 'bg-red-500/10', icon: 'text-red-400', border: 'border-red-500/20' },
  }

  const c = colors[color] || colors.blue

  return (
    <div className={cn(
      'relative overflow-hidden rounded-xl border bg-white/50 p-5 card-hover group',
      c.border
    )}>
      {/* Background glow */}
      <div className={cn('absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500', c.bg)} />

      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">{title}</p>
          <p className="text-3xl font-bold text-slate-900 leading-none mb-1.5">{value ?? '—'}</p>
          {subtitle && (
            <p className="text-xs text-slate-400 leading-snug">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div className={cn(
              'inline-flex items-center gap-1 mt-2 px-2 py-0.5 rounded-full text-xs font-medium',
              trend > 0 ? 'bg-emerald-500/20 text-emerald-400' : trend < 0 ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'
            )}>
              {trend > 0 ? '↑' : trend < 0 ? '↓' : '→'} {Math.abs(trend)}% from last week
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn('p-2.5 rounded-xl', c.bg)}>
            <Icon className={cn('w-5 h-5', c.icon)} />
          </div>
        )}
      </div>
    </div>
  )
}
