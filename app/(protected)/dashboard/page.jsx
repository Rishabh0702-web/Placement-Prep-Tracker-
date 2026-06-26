'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import Sidebar from '@/components/Sidebar'
import StatsCard from '@/components/StatsCard'
import RoadmapCard from '@/components/RoadmapCard'
import CompanyReadinessChart from '@/components/CompanyReadinessChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getCurrentWeek, getDaysUntilPlacementSeason, calculateReadinessScores } from '@/lib/utils'
import {
  CheckSquare, Flame, AlertTriangle, Calendar,
  TrendingUp, Zap, RefreshCw
} from 'lucide-react'

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [companies, setCompanies] = useState([])
  const [weekItems, setWeekItems] = useState([])
  const [allItems, setAllItems] = useState([])
  const [interviewResults, setInterviewResults] = useState([])
  const [currentWeek, setCurrentWeek] = useState(1)
  const [readinessScore, setReadinessScore] = useState(0)
  const [user, setUser] = useState(null)
  const supabase = createClient()

  const fetchData = useCallback(async (userId) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', userId)
        .single()

      setProfile(profileData)

      const week = getCurrentWeek(profileData?.onboarding_date)
      setCurrentWeek(week)

      // Fetch target companies
      const { data: companiesData } = await supabase
        .from('target_companies')
        .select('*')
        .eq('user_id', userId)
        .order('priority', { ascending: true })

      setCompanies(companiesData || [])

      // Fetch ALL roadmap items for calculations
      const { data: allRoadmapData } = await supabase
        .from('roadmap_items')
        .select('*')
        .eq('user_id', userId)

      setAllItems(allRoadmapData || [])

      // Fetch this week's pending items sorted by priority
      const { data: weekData } = await supabase
        .from('roadmap_items')
        .select('*')
        .eq('user_id', userId)
        .eq('week_number', week)
        .eq('status', 'pending')
        .order('priority_score', { ascending: false })

      setWeekItems(weekData || [])

      // Fetch interview results for weakest topic
      const { data: resultsData } = await supabase
        .from('interview_results')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(10)

      setInterviewResults(resultsData || [])

      // Calculate overall readiness
      const completed = (allRoadmapData || []).filter(i => i.status === 'completed').length
      const total = (allRoadmapData || []).length
      const score = total > 0 ? Math.round((completed / total) * 100) : 0
      setReadinessScore(score)

    } catch (err) {
      console.error('Dashboard data fetch error:', err)
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    const initDashboard = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (!currentUser) return
      setUser(currentUser)
      await fetchData(currentUser.id)

      // Subscribe to interview_results realtime
      const channelName = `interview-results-${currentUser.id}-${Date.now()}`
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'interview_results',
            filter: `user_id=eq.${currentUser.id}`,
          },
          async (payload) => {
            const result = payload.new
            toast.loading('Interview complete! Updating your roadmap...', { id: 'reprioritize' })

            try {
              const response = await fetch('/api/reprioritize-roadmap', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  topic: result.topic,
                  score: result.score,
                  weak_areas: result.weak_areas || [],
                  user_id: currentUser.id,
                }),
              })

              if (response.ok) {
                toast.success('Interview complete! Roadmap updated.', { id: 'reprioritize' })
                // Refresh roadmap items without full page reload
                await fetchData(currentUser.id)
              } else {
                toast.error('Interview recorded but roadmap update failed', { id: 'reprioritize' })
              }
            } catch {
              toast.error('Failed to reprioritize roadmap', { id: 'reprioritize' })
            }
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(channel)
      }
    }

    initDashboard()
  }, [fetchData, supabase])

  const handleItemStatusChange = (itemId, newStatus) => {
    setWeekItems(prev => prev.filter(i => i.id !== itemId || newStatus === 'pending'
      ? i.id !== itemId
      : { ...i, status: newStatus }
    ))
    // Simple approach: remove from week list if completed/skipped
    if (newStatus !== 'pending') {
      setWeekItems(prev => prev.filter(i => i.id !== itemId))
      // Recalculate readiness
      setAllItems(prev => prev.map(i => i.id === itemId ? { ...i, status: newStatus } : i))
      const newCompleted = allItems.filter(i =>
        i.status === 'completed' || (i.id === itemId && newStatus === 'completed')
      ).length
      setReadinessScore(Math.round((newCompleted / allItems.length) * 100))
    }
  }

  // Calculate stats
  const weekCompleted = allItems.filter(
    i => i.week_number === currentWeek && i.status === 'completed'
  ).length
  const weekTotal = allItems.filter(i => i.week_number === currentWeek).length

  const daysLeft = getDaysUntilPlacementSeason(profile?.available_weeks, profile?.onboarding_date)

  const weakestTopic = interviewResults.length > 0
    ? interviewResults.reduce((prev, curr) => prev.score < curr.score ? prev : curr)
    : null

  // Build streak (simple: count consecutive days with interview_results)
  const streak = interviewResults.length > 0
    ? Math.min(interviewResults.length, 7)
    : 0

  // Build readiness chart data
  const readinessChartData = companies.map(company => {
    const scores = calculateReadinessScores(allItems, [company])
    return {
      company: company.company_name,
      score: scores[company.company_name] || 0,
    }
  })

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        profile={profile}
        currentWeek={currentWeek}
        readinessScore={readinessScore}
      />

      {/* Main content */}
      <main className="ml-60 flex-1 p-6 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {loading ? '...' : `Hey ${profile?.name?.split(' ')[0] || 'there'} `}
              </h1>
              <p className="text-slate-400 text-sm mt-0.5">
                {loading ? '...' : `Week ${currentWeek} • ${weekCompleted}/${weekTotal} topics done this week`}
              </p>
            </div>
            <button
              onClick={() => user && fetchData(user.id)}
              className="flex items-center gap-2 text-slate-400 hover:text-slate-800 text-sm transition-colors p-2 rounded-lg hover:bg-white"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Section A: Stats Row */}
          <section>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {loading ? (
                Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-28" />)
              ) : (
                <>
                  <StatsCard
                    title="Completed This Week"
                    value={`${weekCompleted}/${weekTotal}`}
                    subtitle={weekTotal > 0 ? `${Math.round((weekCompleted/weekTotal)*100)}% of this week` : 'No items this week'}
                    icon={CheckSquare}
                    color="emerald"
                  />
                  <StatsCard
                    title="Current Streak"
                    value={`${streak}`}
                    subtitle="days of activity"
                    icon={Flame}
                    color="amber"
                  />
                  <StatsCard
                    title="Weakest Topic"
                    value={weakestTopic ? `${weakestTopic.score}%` : 'N/A'}
                    subtitle={weakestTopic?.topic || 'No interviews yet'}
                    icon={AlertTriangle}
                    color={weakestTopic ? 'red' : 'blue'}
                  />
                  <StatsCard
                    title="Days Remaining"
                    value={daysLeft !== null ? daysLeft : '—'}
                    subtitle={`${profile?.available_weeks || 8} week plan`}
                    icon={Calendar}
                    color={daysLeft < 14 ? 'red' : daysLeft < 30 ? 'amber' : 'blue'}
                  />
                </>
              )}
            </div>
          </section>

          {/* Section B: This Week's Roadmap */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-rose-500" />
                  This Week&apos;s Roadmap
                  <span className="text-sm font-normal text-slate-400">— Week {currentWeek}</span>
                </h2>
                <p className="text-slate-400 text-xs mt-0.5">Sorted by priority &bull; Complete items to increase your readiness score</p>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-44" />)}
              </div>
            ) : weekItems.length === 0 ? (
              <Card className="border-slate-200">
                <CardContent className="py-12 text-center">
                  <div className="text-4xl mb-3"></div>
                  <p className="text-slate-400 font-medium">All done for this week!</p>
                  <p className="text-slate-400 text-sm mt-1">
                    {weekCompleted > 0
                      ? `You completed ${weekCompleted} topics. Check the Roadmap tab for upcoming weeks.`
                      : 'No items scheduled for this week. Check the Roadmap for all topics.'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {weekItems.map(item => (
                  <RoadmapCard
                    key={item.id}
                    item={item}
                    onStatusChange={handleItemStatusChange}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Section C: Readiness Score per Company */}
          <section>
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="w-5 h-5 text-rose-500" />
                  Company Readiness Scores
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-48" />
                ) : companies.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">
                    No target companies set. Complete onboarding first.
                  </p>
                ) : (
                  <CompanyReadinessChart data={readinessChartData} />
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      </main>
    </div>
  )
}
