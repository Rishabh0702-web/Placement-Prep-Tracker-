'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import Sidebar from '@/components/Sidebar'
import WeeklyProgressChart from '@/components/WeeklyProgressChart'
import CompanyReadinessChart from '@/components/CompanyReadinessChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getCurrentWeek, calculateReadinessScores, CATEGORY_COLORS } from '@/lib/utils'
import { format } from 'date-fns'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { BarChart3, PieChartIcon, CheckCircle2, TrendingUp, Calendar } from 'lucide-react'

const PIE_COLORS = {
  DSA: '#3B82F6',
  Aptitude: '#F59E0B',
  CoreCS: '#10B981',
  CompanyResearch: '#8B5CF6',
}

export default function ProgressPage() {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [companies, setCompanies] = useState([])
  const [allItems, setAllItems] = useState([])
  const [interviewResults, setInterviewResults] = useState([])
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

      const { data: companiesData } = await supabase
        .from('target_companies')
        .select('*')
        .eq('user_id', user.id)

      setCompanies(companiesData || [])

      const { data: itemsData } = await supabase
        .from('roadmap_items')
        .select('*')
        .eq('user_id', user.id)

      setAllItems(itemsData || [])

      const { data: resultsData } = await supabase
        .from('interview_results')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false })

      setInterviewResults(resultsData || [])

      const completed = (itemsData || []).filter(i => i.status === 'completed').length
      const total = (itemsData || []).length
      setReadinessScore(total > 0 ? Math.round((completed / total) * 100) : 0)
    } catch (err) {
      console.error('Progress fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Build weekly progress data
  const weeklyData = Array.from(
    { length: profile?.available_weeks || 8 },
    (_, i) => {
      const weekNum = i + 1
      const weekItems = allItems.filter(item => item.week_number === weekNum)
      const completed = weekItems.filter(i => i.status === 'completed').length
      const total = weekItems.length
      return {
        week: `W${weekNum}`,
        completion: total > 0 ? Math.round((completed / total) * 100) : 0,
      }
    }
  )

  // Category distribution data (for completed items)
  const completedItems = allItems.filter(i => i.status === 'completed')
  const categoryData = Object.entries(
    completedItems.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1
      return acc
    }, {})
  ).map(([name, value]) => ({ name, value, color: PIE_COLORS[name] || '#64748B' }))

  // Streak calendar (last 28 days)
  const calendarDays = Array.from({ length: 28 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (27 - i))
    const dateStr = date.toISOString().split('T')[0]
    const hasActivity = interviewResults.some(r =>
      r.completed_at && r.completed_at.startsWith(dateStr)
    ) || allItems.some(item =>
      item.status === 'completed' &&
      item.created_at && item.created_at.startsWith(dateStr)
    )
    return { date, dateStr, hasActivity, dayNum: date.getDate(), dayName: format(date, 'EEE') }
  })

  // Company readiness
  const readinessChartData = companies.map(company => {
    const scores = calculateReadinessScores(allItems, [company])
    return {
      company: company.company_name,
      score: scores[company.company_name] || 0,
    }
  })

  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xl">
          <p className="text-sm font-medium" style={{ color: payload[0].payload.color }}>
            {payload[0].name}
          </p>
          <p className="text-slate-400 text-sm">{payload[0].value} topics completed</p>
        </div>
      )
    }
    return null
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
              <BarChart3 className="w-6 h-6 text-rose-500" />
              Progress Analytics
            </h1>
            <p className="text-slate-400 text-sm mt-0.5">
              {loading ? '...' : `${completedItems.length} topics completed out of ${allItems.length} total`}
            </p>
          </div>

          {/* Summary stats */}
          {!loading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Completed', value: completedItems.length, color: 'text-emerald-400' },
                { label: 'In Progress', value: allItems.filter(i => i.status === 'pending').length, color: 'text-rose-500' },
                { label: 'Skipped', value: allItems.filter(i => i.status === 'skipped').length, color: 'text-slate-400' },
                { label: 'Mock Interviews', value: interviewResults.length, color: 'text-purple-400' },
              ].map(stat => (
                <Card key={stat.label} className="border-slate-200 text-center p-4">
                  <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-slate-400 text-xs mt-1">{stat.label}</p>
                </Card>
              ))}
            </div>
          )}

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weekly completion chart */}
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-4 h-4 text-rose-500" />
                  Weekly Completion
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-52" />
                ) : (
                  <WeeklyProgressChart data={weeklyData} />
                )}
              </CardContent>
            </Card>

            {/* Category distribution */}
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <PieChartIcon className="w-4 h-4 text-purple-400" />
                  Topic Category Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-52" />
                ) : categoryData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-slate-400 text-sm">
                    Complete some topics to see distribution
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={210}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} fillOpacity={0.85} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomPieTooltip />} />
                      <Legend
                        formatter={(value) => (
                          <span style={{ color: '#94A3B8', fontSize: '12px' }}>{value}</span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Company Readiness */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="w-4 h-4 text-rose-500" />
                Company Readiness Scores
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-48" />
              ) : (
                <CompanyReadinessChart data={readinessChartData} />
              )}
            </CardContent>
          </Card>

          {/* Activity Calendar */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="w-4 h-4 text-emerald-400" />
                Activity Calendar (Last 28 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-20" />
              ) : (
                <div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((day, i) => (
                      <div
                        key={i}
                        title={`${format(day.date, 'MMM d')} ${day.hasActivity ? '— Active' : '— No activity'}`}
                        className={`
                          h-9 w-full rounded-lg flex items-center justify-center text-xs font-medium transition-all duration-200
                          ${day.hasActivity
                            ? 'bg-emerald-500/30 border border-emerald-500/40 text-emerald-300'
                            : 'bg-white border border-slate-200 text-slate-400'
                          }
                        `}
                      >
                        {day.dayNum}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/40" />
                      Active day
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-white border border-slate-200" />
                      No activity
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Completed Topics Table */}
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Completed Topics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-10" />)}
                </div>
              ) : completedItems.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-8">
                  No completed topics yet. Start working on your roadmap!
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-400 text-xs uppercase tracking-wider border-b border-slate-200">
                        <th className="text-left pb-3 font-medium">Topic</th>
                        <th className="text-left pb-3 font-medium">Category</th>
                        <th className="text-left pb-3 font-medium">Week</th>
                        <th className="text-right pb-3 font-medium">Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {completedItems
                        .sort((a, b) => a.week_number - b.week_number)
                        .map(item => (
                          <tr key={item.id} className="hover:bg-slate-100 transition-colors">
                            <td className="py-3 text-slate-800 font-medium">{item.topic}</td>
                            <td className="py-3">
                              <Badge variant={item.category}>{item.category}</Badge>
                            </td>
                            <td className="py-3 text-slate-400">Week {item.week_number}</td>
                            <td className="py-3 text-slate-400 text-right">{item.estimated_hours}h</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
