import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

export default function CompletionsChart({ data = [] }) {
  const chartData = data.map((item) => ({
    ...item,
    week: item.week,
    count: item.count ?? item.completions,
  }))
  const max = Math.max(0, ...chartData.map(d => d.count))
  return (
    <div role="img" aria-label="Bar chart showing weekly lesson completions">
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: 'var(--tw-bg)', border: '1px solid #e4e4e7', borderRadius: 8, fontSize: 12 }}
            cursor={{ fill: 'rgba(79,70,229,0.06)' }}
          />
          <Bar dataKey="count" radius={[5, 5, 0, 0]}>
            {chartData.map((d, i) => (
              <Cell key={i} fill={d.count === max ? '#10B981' : '#4F46E5'} fillOpacity={d.count === max ? 1 : 0.7} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}