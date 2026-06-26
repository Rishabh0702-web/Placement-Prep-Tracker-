'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { cn, CATEGORY_COLORS } from '@/lib/utils'
import { Clock, CheckCircle2, SkipForward, ExternalLink, Zap } from 'lucide-react'

const STATUS_ICONS = {
  pending: null,
  completed: CheckCircle2,
  skipped: SkipForward,
}

export default function RoadmapCard({ item, onStatusChange, showWeek = false }) {
  const [loading, setLoading] = useState(null)
  const supabase = createClient()
  const catColor = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.DSA

  const handleStatusChange = async (newStatus) => {
    setLoading(newStatus)
    try {
      const { error } = await supabase
        .from('roadmap_items')
        .update({ status: newStatus })
        .eq('id', item.id)

      if (error) throw error

      toast.success(
        newStatus === 'completed'
          ? ` "${item.topic}" marked complete!`
          : `⏭️ "${item.topic}" skipped`
      )

      onStatusChange?.(item.id, newStatus)
    } catch (err) {
      toast.error('Failed to update status')
      console.error(err)
    } finally {
      setLoading(null)
    }
  }

  const handleStartInterview = () => {
    const interviewUrl = process.env.NEXT_PUBLIC_INTERVIEW_URL || 'http://localhost:3001'
    const encodedTopic = encodeURIComponent(item.topic)
    window.open(`${interviewUrl}/interview?topic=${encodedTopic}`, '_blank')
  }

  const isCompleted = item.status === 'completed'
  const isSkipped = item.status === 'skipped'
  const isDone = isCompleted || isSkipped

  return (
    <div className={cn(
      'group relative rounded-xl border bg-white/50 p-4 transition-all duration-300 card-hover',
      isDone ? 'border-slate-200/30 opacity-60' : 'border-slate-200 hover:border-slate-600',
      isCompleted && 'border-emerald-500/20'
    )}>
      {/* Priority indicator strip */}
      <div
        className="absolute left-0 top-3 bottom-3 w-1 rounded-full opacity-70"
        style={{
          background: item.priority_score >= 75 ? '#EF4444' :
                      item.priority_score >= 50 ? '#F59E0B' : '#3B82F6'
        }}
      />

      <div className="pl-3">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge variant={item.category}>{item.category}</Badge>
              {showWeek && (
                <span className="text-xs text-slate-400">Week {item.week_number}</span>
              )}
              {isCompleted && (
                <span className="text-xs text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Done
                </span>
              )}
              {isSkipped && (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <SkipForward className="w-3 h-3" /> Skipped
                </span>
              )}
            </div>
            <h3 className={cn(
              'font-semibold text-sm leading-snug',
              isDone ? 'text-slate-400 line-through' : 'text-slate-900'
            )}>
              {item.topic}
            </h3>
          </div>

          {/* Estimated hours */}
          <div className="flex items-center gap-1.5 text-slate-400 flex-shrink-0">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-xs">{item.estimated_hours}h</span>
          </div>
        </div>

        {/* Priority score bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-slate-400">Priority</span>
            <span className={cn(
              'text-xs font-semibold',
              item.priority_score >= 75 ? 'text-red-400' :
              item.priority_score >= 50 ? 'text-amber-400' : 'text-rose-500'
            )}>
              {Math.round(item.priority_score)}/100
            </span>
          </div>
          <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                item.priority_score >= 75 ? 'bg-red-500' :
                item.priority_score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
              )}
              style={{ width: `${item.priority_score}%` }}
            />
          </div>
        </div>

        {/* Action buttons */}
        {!isDone && (
          <div className="flex gap-2">
            <Button
              variant="success"
              size="sm"
              onClick={() => handleStatusChange('completed')}
              disabled={loading !== null}
              className="flex-1 text-xs"
            >
              {loading === 'completed' ? (
                <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Mark Complete
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleStartInterview}
              className="flex-1 text-xs"
            >
              <Zap className="w-3.5 h-3.5" />
              Mock Interview
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleStatusChange('skipped')}
              disabled={loading !== null}
              className="flex-shrink-0"
              title="Skip topic"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        {isDone && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleStatusChange('pending')}
            disabled={loading !== null}
            className="text-xs text-slate-400 hover:text-slate-400"
          >
            Undo
          </Button>
        )}
      </div>
    </div>
  )
}
