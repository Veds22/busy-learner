import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, TrendingUp, Award, ClockArrowUp } from 'lucide-react'
import { getInstructorStats, getActivityLog } from '../../api/stats'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import { fmtRelative } from '../../utils/formatDate'

const ACTIVITY_LOG_PAGE_SIZE = 10

const ACTIVITY_LABELS = {
  course_created: 'Course created',
  course_updated: 'Course updated',
  course_published: 'Course published',
  course_archived: 'Course archived',
  course_restored: 'Course restored',
  lesson_created: 'Lesson created',
  lesson_updated: 'Lesson updated',
  lesson_deleted: 'Lesson deleted',
  lesson_reordered: 'Lesson order changed',
  enrollment_created: 'Learner enrolled',
  enrollment_bulk: 'Learners bulk enrolled',
  enrollment_removed: 'Learner removed',
  progress_updated: 'Lesson progress updated',
  thread_created: 'Discussion started',
  post_created: 'Discussion post created',
  post_deleted: 'Discussion post deleted',
  user_registered: 'Account registered',
}

function getActivityLabel(eventType = '') {
  return ACTIVITY_LABELS[eventType]
    ?? eventType.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export default function InstructorStatsPage() {
  const [activityPage, setActivityPage] = useState(1)
  const { data: stats } = useQuery({
    queryKey: ['instructor-stats'],
    queryFn:  () => getInstructorStats().then(r => r.data),
  })
  const {
    data: logData,
    isLoading: logLoading,
    isError: logError,
    refetch: refetchLog,
  } = useQuery({
    queryKey: ['activity-log', activityPage],
    queryFn:  () => getActivityLog({
      page: activityPage,
      page_size: ACTIVITY_LOG_PAGE_SIZE,
    }).then(r => r.data),
  })

  const log = logData?.items ?? []
  const total = logData?.total ?? 0
  const totalPages = logData?.total_pages ?? 1
  const firstItem = total ? (activityPage - 1) * ACTIVITY_LOG_PAGE_SIZE + 1 : 0
  const lastItem = Math.min(activityPage * ACTIVITY_LOG_PAGE_SIZE, total)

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
      <div className="card overflow-hidden p-0">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-zinc-200 dark:border-zinc-700">
          <ClockArrowUp size={16} className="text-zinc-400" />
          <h2 className="text-sm font-semibold">Activity log</h2>
          <span className="ml-auto tag tag-neutral text-[11px]">
            🔒 Append-only · immutable
          </span>
        </div>
        <div className="overflow-x-auto">
        <table className="tbl min-w-[680px]" aria-label="Activity log">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">User</th>
              <th scope="col">Action</th>
              <th scope="col">Resource</th>
            </tr>
          </thead>
          <tbody>
            {logLoading ? (
              <tr><td colSpan={4} className="py-8 text-center text-sm text-zinc-400">Loading activity…</td></tr>
            ) : logError ? (
              <tr>
                <td colSpan={4} className="py-8 text-center">
                  <p className="mb-2 text-sm text-red-600 dark:text-red-400" role="alert">Could not load activity log.</p>
                  <button className="btn btn-secondary btn-sm" onClick={() => refetchLog()}>Try again</button>
                </td>
              </tr>
            ) : log.length ? log.map((entry) => (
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
                    {getActivityLabel(entry.event_type)}
                  </span>
                </td>
                <td className="text-sm text-zinc-500">{entry.description}</td>
              </tr>
            )) : (
              <tr><td colSpan={4} className="py-8 text-center text-sm text-zinc-400">No activity recorded yet.</td></tr>
            )}
          </tbody>
        </table>
        </div>
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 px-5 py-3 dark:border-zinc-700">
            <p className="text-xs text-zinc-400">
              Showing {firstItem}–{lastItem} of {total} activities
            </p>
            <div className="flex items-center gap-2">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setActivityPage((page) => page - 1)}
                disabled={activityPage <= 1}
                aria-label="Previous activity page"
              >
                Previous
              </button>
              <span className="text-xs text-zinc-400">Page {activityPage} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setActivityPage((page) => page + 1)}
                disabled={activityPage >= totalPages}
                aria-label="Next activity page"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}