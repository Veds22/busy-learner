import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Users, BookOpen, TrendingUp, Award, ClockArrowUp, ExternalLink } from 'lucide-react'
import { getInstructorStats, getActivityLog } from '../../api/stats'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import EnrollmentBreakdown from '../../components/dashboard/EnrollmentBreakdown'
import { fmtRelative } from '../../utils/formatDate'

const MOCK_STATS = {
  total_courses: 6, published: 4, total_learners: 257,
  total_completions: 58, active_learners: 134, completion_rate: 41,
  weekly_chart: [
    { week: 'W1', count: 3 }, { week: 'W2', count: 5 }, { week: 'W3', count: 2 },
    { week: 'W4', count: 8 }, { week: 'W5', count: 6 }, { week: 'W6', count: 10 },
    { week: 'W7', count: 7 }, { week: 'W8', count: 9 },
  ],
  courses: [
    { id: 1, title: 'Intro to Python',    enrolled: 48, completions: 21 },
    { id: 2, title: 'SQL for Beginners',  enrolled: 37, completions: 14 },
    { id: 3, title: 'React Fundamentals', enrolled: 29, completions: 9  },
    { id: 4, title: 'ML Foundations',     enrolled: 82, completions: 14 },
  ],
}

const MOCK_LOG = [
  { id: 1, actor_name: 'Jane D.',  action: 'lesson_completed',  resource: 'Intro to Python › Lesson 2', created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 2, actor_name: 'Sam R.',   action: 'enrolled',           resource: 'SQL for Beginners',          created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 3, actor_name: 'Mike K.',  action: 'course_published',   resource: 'React Fundamentals',         created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 4, actor_name: 'Alice L.', action: 'lesson_completed',  resource: 'SQL › Lesson 5',             created_at: new Date(Date.now() - 172800000).toISOString() },
  { id: 5, actor_name: 'Mike K.',  action: 'course_archived',    resource: 'DevOps Basics',              created_at: new Date(Date.now() - 259200000).toISOString() },
]

const ACTION_BADGE = {
  lesson_completed: 'tag-indigo',
  enrolled:         'tag-emerald',
  course_published: 'tag-emerald',
  course_archived:  'tag-red',
  course_created:   'tag-amber',
}

export default function InstructorStatsPage() {
  const nav = useNavigate()

  const { data: stats } = useQuery({
    queryKey: ['instructor-stats'],
    queryFn:  () => getInstructorStats().then(r => r.data),
    placeholderData: MOCK_STATS,
  })
  const { data: logData } = useQuery({
    queryKey: ['activity-log'],
    queryFn:  () => getActivityLog({ limit: 20 }).then(r => r.data),
    placeholderData: { items: MOCK_LOG },
  })

  const s   = stats ?? MOCK_STATS
  const log = logData?.items ?? MOCK_LOG

  return (
    <div className="max-w-5xl space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Instructor stats</h1>

      {/* Headline stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total courses"      value={s.total_courses}       icon={BookOpen}  accent="indigo"  />
        <StatCard label="Total learners"     value={s.total_learners}      icon={Users}     accent="emerald" delta="8 this month" deltaUp />
        <StatCard label="Total completions"  value={s.total_completions}   icon={Award}     accent="emerald" delta="12 this week" deltaUp />
        <StatCard label="Avg completion rate" value={`${s.completion_rate ?? 0}%`} icon={TrendingUp} accent="amber" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Completions — last 8 weeks</h2>
            <span className="tag tag-indigo text-[11px]">date_trunc SQL</span>
          </div>
          <CompletionsChart data={s.weekly_chart} />
        </div>

        {/* Per-course breakdown */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Completion rate by course</h2>
          </div>
          <EnrollmentBreakdown courses={s.courses ?? []} />
          <div className="mt-4 flex flex-col gap-1">
            {(s.courses ?? []).map(c => (
              <button
                key={c.id}
                className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all text-left"
                onClick={() => nav(`/courses/${c.id}/stats`)}
              >
                <span className="text-xs text-zinc-500 truncate">{c.title}</span>
                <span className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-300 flex-shrink-0 ml-2">
                  Details <ExternalLink size={10} />
                </span>
              </button>
            ))}
          </div>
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
                  <span className={`tag ${ACTION_BADGE[entry.action] ?? 'tag-neutral'} text-[11px]`}>
                    {entry.action}
                  </span>
                </td>
                <td className="text-sm text-zinc-500">{entry.resource}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}