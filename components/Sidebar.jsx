'use client'

import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Map, BarChart3, MessageSquare,
  Zap, LogOut, Calendar, ChevronRight, Trophy
} from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/roadmap', icon: Map, label: 'Roadmap' },
  { href: '/progress', icon: BarChart3, label: 'Progress' },
  { href: '/mock-interview', icon: MessageSquare, label: 'Mock Interview', external: true },
]

export default function Sidebar({ profile, currentWeek, readinessScore }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    toast.success('Logged out successfully')
    router.push('/login')
    router.refresh()
  }

  const handleMockInterview = () => {
    const interviewUrl = process.env.NEXT_PUBLIC_INTERVIEW_URL || 'http://localhost:3001'
    window.open(interviewUrl, '_blank')
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-slate-200 flex flex-col z-40">
      {/* Logo */}
      <div className="p-5 border-b border-slate-200">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="p-1.5 bg-rose-500 rounded-lg flex-shrink-0">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold gradient-text">PlacementPath</span>
        </Link>
        {profile?.name && (
          <p className="text-xs text-slate-400 mt-2 truncate">Hello, {profile.name.split(' ')[0]} </p>
        )}
      </div>

      {/* Current Week */}
      <div className="px-4 py-3 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          <span>Week {currentWeek || 1} of {profile?.available_weeks || 8}</span>
        </div>
        {profile?.available_weeks && (
          <div className="mt-2 h-1 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-rose-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, ((currentWeek || 1) / profile.available_weeks) * 100)}%` }}
            />
          </div>
        )}
      </div>

      {/* Readiness Score */}
      <div className="px-4 py-4 border-b border-slate-200">
        <p className="text-xs text-slate-400 uppercase tracking-wider mb-2">Overall Readiness</p>
        <div className="flex items-end gap-2">
          <span className="text-4xl font-bold gradient-text">{readinessScore || 0}</span>
          <span className="text-slate-400 text-sm mb-1">/100</span>
        </div>
        <div className="mt-2 h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              (readinessScore || 0) >= 70 ? 'bg-emerald-500' :
              (readinessScore || 0) >= 40 ? 'bg-amber-500' : 'bg-rose-500'
            }`}
            style={{ width: `${readinessScore || 0}%` }}
          />
        </div>
        <p className="text-xs text-slate-400 mt-1">
          {(readinessScore || 0) >= 70 ? ' Interview ready!' :
           (readinessScore || 0) >= 40 ? ' Good progress' : ' Keep going!'}
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          if (item.external) {
            return (
              <button
                key={item.label}
                onClick={handleMockInterview}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-white transition-all duration-200 group text-sm"
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
                <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )
          }

          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group text-sm',
                isActive
                  ? 'bg-rose-50 text-rose-600 border border-rose-200/50 font-semibold'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              )}
            >
              <item.icon className={cn('w-4 h-4 flex-shrink-0', isActive && 'text-rose-600')} />
              <span className="font-medium">{item.label}</span>
              {isActive && <div className="ml-auto w-1.5 h-1.5 bg-rose-500 rounded-full" />}
            </Link>
          )
        })}
      </nav>

      {/* Profile & Logout */}
      <div className="p-3 border-t border-slate-200 space-y-1">
        {profile?.college && (
          <div className="px-3 py-2 rounded-xl bg-white/50">
            <div className="flex items-center gap-2">
              <Trophy className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
              <p className="text-xs text-slate-400 truncate">{profile.college}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 text-sm"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
