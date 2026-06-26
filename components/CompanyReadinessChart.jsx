'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList
} from 'recharts'
import { CATEGORY_COLORS } from '@/lib/utils'

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0]
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xl">
        <p className="text-sm font-semibold text-slate-900">{d.payload.company}</p>
        <p className="text-lg font-bold text-rose-500 mt-0.5">{d.value}%</p>
        <p className="text-xs text-slate-400 mt-1">
          {d.value >= 70 ? ' Interview ready' :
           d.value >= 40 ? ' Good progress' : ' Keep preparing'}
        </p>
      </div>
    )
  }
  return null
}

export default function CompanyReadinessChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
        Complete some roadmap items to see readiness scores
      </div>
    )
  }

  const chartData = data.map(d => ({
    company: d.company,
    score: d.score,
  }))

  const getBarColor = (score) => {
    if (score >= 70) return '#10B981'
    if (score >= 40) return '#F59E0B'
    return '#3B82F6'
  }

  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 52)}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 5, right: 60, left: 0, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 100]}
          tick={{ fill: '#64748B', fontSize: 11 }}
          tickFormatter={v => `${v}%`}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="company"
          tick={{ fill: '#94A3B8', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={90}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={28}>
          {chartData.map((entry, index) => (
            <Cell key={index} fill={getBarColor(entry.score)} fillOpacity={0.85} />
          ))}
          <LabelList
            dataKey="score"
            position="right"
            formatter={v => `${v}%`}
            style={{ fill: '#94A3B8', fontSize: 11, fontWeight: 600 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
