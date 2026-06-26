'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import Sidebar from '@/components/Sidebar'
import RoadmapCard from '@/components/RoadmapCard'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getCurrentWeek } from '@/lib/utils'
import { Map, Filter } from 'lucide-react'

const CATEGORIES = ['All', 'DSA', 'Aptitude', 'CoreCS', 'CompanyResearch']
const CATEGORY_LABELS = {
  CompanyResearch: 'Company'
}

export default function RoadmapPage() {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [companies, setCompanies] = useState([])
  const [allItems, setAllItems] = useState([])
  const [activeWeek, setActiveWeek] = useState(1)
  const [activeCategory, setActiveCategory] = useState('All')
  const [currentWeek, setCurrentWeek] = useState(1)
  const [readinessScore, setReadinessScore] = useState(0)
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profileData } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', user.id)
        .single()

      setProfile(profileData)

      const week = getCurrentWeek(profileData?.onboarding_date)
      setCurrentWeek(week)
      setActiveWeek(week)

      const { data: companiesData } = await supabase
        .from('target_companies')
        .select('*')
        .eq('user_id', user.id)

      setCompanies(companiesData || [])

      const { data: itemsData } = await supabase
        .from('roadmap_items')
        .select('*')
        .eq('user_id', user.id)
        .order('priority_score', { ascending: false })

      setAllItems(itemsData || [])

      const completed = (itemsData || []).filter(i => i.status === 'completed').length
      const total = (itemsData || []).length
      setReadinessScore(total > 0 ? Math.round((completed / total) * 100) : 0)
    } catch (err) {
      console.error('Roadmap fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleItemStatusChange = (itemId, newStatus) => {
    setAllItems(prev => prev.map(i => i.id === itemId ? { ...i, status: newStatus } : i))
    const updatedItems = allItems.map(i => i.id === itemId ? { ...i, status: newStatus } : i)
    const completed = updatedItems.filter(i => i.status === 'completed').length
    setReadinessScore(Math.round((completed / updatedItems.length) * 100))
  }

  const availableWeeks = profile?.available_weeks || 8
  const weeks = Array.from({ length: availableWeeks }, (_, i) => i + 1)

  const filteredItems = allItems.filter(item => {
    const weekMatch = item.week_number === activeWeek
    const categoryMatch = activeCategory === 'All' || item.category === activeCategory
    return weekMatch && categoryMatch
  })

  const weekStats = (weekNum) => {
    const weekItems = allItems.filter(i => i.week_number === weekNum)
    const completed = weekItems.filter(i => i.status === 'completed').length
    return { total: weekItems.length, completed }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        profile={profile}
        currentWeek={currentWeek}
        readinessScore={readinessScore}
      />

      <main className="ml-60 flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Map className="w-6 h-6 text-rose-500" />
              Your Roadmap
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {loading ? '...' : `${allItems.filter(i => i.status === 'completed').length} / ${allItems.length} topics completed`}
            </p>
          </div>

          {/* Week tabs */}
          <div className="overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 pb-1 min-w-max">
              {loading ? (
                Array(8).fill(0).map((_, i) => <Skeleton key={i} className="h-10 w-20 rounded-xl" />)
              ) : weeks.map(w => {
                const stats = weekStats(w)
                const isCurrent = w === currentWeek
                const isActive = w === activeWeek
                return (
                  <button
                    key={w}
                    onClick={() => setActiveWeek(w)}
                    className={`
                      flex flex-col items-center px-4 py-2 rounded-xl border text-xs font-medium transition-all duration-200 flex-shrink-0
                      ${isActive
                        ? 'bg-rose-500/20 border-rose-500 text-blue-300'
                        : 'bg-white border-slate-200 text-slate-400 hover:border-slate-600 hover:text-slate-800'
                      }
                    `}
                  >
                    <span className="font-semibold">Week {w}</span>
                    <span className="opacity-70 mt-0.5">
                      {stats.completed}/{stats.total}
                      {isCurrent && <span className="ml-1 text-rose-500">●</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Category filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-slate-400" />
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`
                  px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200
                  ${activeCategory === cat
                    ? cat === 'All'
                      ? 'bg-slate-600 border-slate-500 text-slate-900'
                      : cat === 'DSA'
                        ? 'bg-rose-500/20 border-rose-500/50 text-blue-300'
                        : cat === 'Aptitude'
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                          : cat === 'CoreCS'
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                    : 'bg-white border-slate-200 text-slate-400 hover:border-slate-600'
                  }
                `}
              >
                {CATEGORY_LABELS[cat] || cat}
                <span className="ml-1.5 opacity-60">
                  {cat === 'All'
                    ? allItems.filter(i => i.week_number === activeWeek).length
                    : allItems.filter(i => i.week_number === activeWeek && i.category === cat).length
                  }
                </span>
              </button>
            ))}
          </div>

          {/* Items grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array(9).fill(0).map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
            </div>
          ) : filteredItems.length === 0 ? (
            <Card className="border-slate-200">
              <CardContent className="py-16 text-center">
                <div className="text-5xl mb-4"></div>
                <p className="text-slate-400 font-medium text-lg">No items here</p>
                <p className="text-slate-400 text-sm mt-2">
                  {activeCategory !== 'All'
                    ? `No ${activeCategory} topics in Week ${activeWeek}`
                    : `Week ${activeWeek} has no topics yet`
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="text-xs text-slate-400 -mb-2">
                {filteredItems.length} topics • {filteredItems.filter(i => i.status === 'completed').length} completed
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredItems.map(item => (
                  <RoadmapCard
                    key={item.id}
                    item={item}
                    onStatusChange={handleItemStatusChange}
                    showWeek={false}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
