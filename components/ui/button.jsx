import { cn } from '@/lib/utils'

export function Button({ children, variant = 'default', size = 'md', className, disabled, ...props }) {
  const variants = {
    default: 'bg-rose-500 hover:bg-rose-600 text-white border-transparent',
    outline: 'bg-transparent hover:bg-slate-700 text-slate-400 border-slate-600 hover:text-white',
    ghost: 'bg-transparent hover:bg-slate-700/50 text-slate-400 hover:text-white border-transparent',
    destructive: 'bg-red-600 hover:bg-red-700 text-white border-transparent',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent',
    secondary: 'bg-slate-700 hover:bg-slate-600 text-slate-800 border-slate-600',
  }

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
    icon: 'p-2',
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 focus:ring-offset-slate-900',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
