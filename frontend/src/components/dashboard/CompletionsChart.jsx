import React from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const MOCK = [
  { week: 'W1', count: 3 }, { week: 'W2', count: 5 }, { week: 'W3', count: 2 },
  { week: 'W4', count: 8 }, { week: 'W5', count: 6 }, { week: 'W6', count: 10 },
  { week: 'W7', count: 7 }, { week: 'W8', count: 9 },
]

export default function CompletionsChart({ data = MOCK }) {
  const max = Math.max(...data.map(d => d.count))
  return (
    <div role="img" aria-label="Bar chart showing weekly lesson completions">
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ background: 'var(--tw-bg)', border: '1px solid #e4e4e7', borderRadius: 8, fontSize: 12 }}
            cursor={{ fill: 'rgba(79,70,229,0.06)' }}
          />
          <Bar dataKey="count" radius={[5, 5, 0, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.count === max ? '#10B981' : '#4F46E5'} fillOpacity={d.count === max ? 1 : 0.7} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}