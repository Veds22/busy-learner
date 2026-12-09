import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, TrendingUp, Award, ClockArrowUp } from 'lucide-react'
import { getInstructorStats, getActivityLog } from '../../api/stats'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import { fmtRelative } from '../../utils/formatDate'

export default function InstructorStatsPage() {
  const { data: stats } = useQuery({
    queryKey: ['instructor-stats'],
    queryFn:  () => getInstructorStats().then(r => r.data),
  })
  const { data: logData } = useQuery({
    queryKey: ['activity-log'],
    queryFn:  () => getActivityLog({ page: 1, page_size: 20 }).then(r => r.data),
  })

  const log = logData?.items ?? []

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Instructor stats</h1>

      {/* Headline stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total courses" value={stats?.total_courses ?? 0} icon={BookOpen} accent="indigo" />
        <StatCard label="Published courses" value={stats?.published_courses ?? 0} icon={BookOpen} accent="emerald" />
        <StatCard label="Total enrollments" value={stats?.total_enrollments ?? 0} icon={Award} accent="emerald" />
        <StatCard label="Completion rate" value={`${stats?.overall_completion_rate ?? 0}%`} icon={TrendingUp} accent="amber" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Completions — last 8 weeks</h2>
            <span className="tag tag-indigo text-[11px]">date_trunc SQL</span>
          </div>
          <CompletionsChart data={stats?.weekly_completions ?? []} />
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold mb-4">Published courses</h2>
          <p className="text-3xl font-semibold">{stats?.published_courses ?? 0}</p>
          <p className="text-sm text-zinc-400 mt-2">of {stats?.total_courses ?? 0} total courses</p>
        </div>
      </div>

      {/* Activity log */}
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <ClockArrowUp size={16} className="text-zinc-400" />
          <h2 className="text-sm font-semibold">Activity log</h2>
          <span className="ml-auto tag tag-neutral text-[11px]">
            🔒 Append-only · immutable
          </span>
        </div>
        <table className="tbl" aria-label="Activity log">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">User</th>
              <th scope="col">Action</th>
              <th scope="col">Resource</th>
            </tr>
          </thead>
          <tbody>
            {log.map((entry) => (
              <tr key={entry.id}>
                <td className="text-xs text-zinc-400 whitespace-nowrap">{fmtRelative(entry.created_at)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 flex items-center justify-center text-[10px] font-semibold flex-shrink-0" aria-hidden="true">
                      {entry.actor_name?.charAt(0)}
                    </div>
                    <span className="text-sm">{entry.actor_name}</span>
                  </div>
                </td>
                <td>
                  <span className="tag tag-neutral text-[11px]">
                    {entry.event_type}
                  </span>
                </td>
                <td className="text-sm text-zinc-500">{entry.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}