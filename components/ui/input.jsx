import { cn } from '@/lib/utils'

export function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      className={cn(
        'w-full rounded-lg border border-slate-600 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200',
        'focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  )
}

export function Label({ children, className, ...props }) {
  return (
    <label
      className={cn('block text-sm font-medium text-slate-400 mb-1.5', className)}
      {...props}
    >
      {children}
    </label>
  )
}

export function Select({ children, className, ...props }) {
  return (
    <select
      className={cn(
        'w-full rounded-lg border border-slate-600 bg-white px-4 py-2.5 text-sm text-slate-900 transition-all duration-200',
        'focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        'w-full rounded-lg border border-slate-600 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 resize-none',
        'focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  )
}
