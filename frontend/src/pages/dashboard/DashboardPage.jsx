import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, BookOpen, CheckCircle, Plus, TrendingUp, Award, UsersRound, RotateCcw } from 'lucide-react'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import AlertItem from '../../components/alerts/AlertItem'
import StatusBadge from '../../components/courses/StatusBadge'
import { getDashboard } from '../../api/dashboard'
import { getAlerts } from '../../api/alerts'
import { useAlertStore } from '../../store/alertStore'
import { useAuth } from '../../hooks/useAuth'
import { useCourses, useRestoreCourse } from '../../hooks/useCourses'

export default function DashboardPage() {
  const nav = useNavigate()
  const { user, isInstructor } = useAuth()
  const setAlerts = useAlertStore((s) => s.setAlerts)
  const alerts    = useAlertStore((s) => s.alerts)
  const isLearner = user?.role === 'learner'
  const restoreCourse = useRestoreCourse()

  const { data: dashboard } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboard().then((r) => r.data),
  })
  const instructorCoursesQuery = useCourses(
    { instructor_id: user?.id, sort_by: 'created_at', order: 'desc', page: 1, page_size: 100 },
    isInstructor && !!user?.id,
  )
  useQuery({
    queryKey: ['alerts'],
    queryFn: () => getAlerts().then((r) => { setAlerts(r.data); return r.data }),
    enabled: isLearner,
    refetchOnMount: 'always',
  })

  const chartData = dashboard?.weekly_completions ?? []
  const completedLessons = dashboard?.enrollments?.reduce(
    (total, enrollment) => total + enrollment.completed_lessons,
    0,
  ) ?? 0
  const enrolled = dashboard?.total_enrolled ?? dashboard?.total_enrollments ?? 0
  const completed = dashboard?.completed ?? dashboard?.total_completions ?? 0
  const inProgress = dashboard?.in_progress ?? dashboard?.active_learners ?? 0
  const activityCount = isLearner ? completedLessons : dashboard?.active_learners ?? 0
  const completionRate = dashboard?.overall_completion_rate
    ?? (enrolled ? Math.round((completed / enrolled) * 100) : 0)
  const instructorCourses = instructorCoursesQuery.data?.items ?? []

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Good morning, {user?.full_name?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          {isInstructor ? 'Manage your courses and track learner activity.' : "Here's your learning overview."}
        </p>
      </div>

      {/* Inactivity alerts */}
      {isLearner && alerts.length > 0 && (
        <div className="flex flex-col gap-2" aria-live="polite">
          {alerts.map((a) => <AlertItem key={a.enrollment_id} alert={a} />)}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label={isLearner ? 'Enrolled' : 'Enrollments'} value={enrolled} icon={BookOpen} accent="indigo" />
        <StatCard label="Completed" value={completed} icon={CheckCircle} accent="emerald" />
        <StatCard label={isLearner ? 'In progress' : 'Active learners'} value={inProgress} icon={TrendingUp} accent="amber" />
        <StatCard label={isLearner ? 'Lessons done' : 'Completion rate'} value={isLearner ? activityCount : `${completionRate}%`} icon={Award} accent="zinc" />
      </div>

      {isInstructor && (
        <section className="space-y-3" aria-labelledby="instructor-courses-heading">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="instructor-courses-heading" className="text-base font-semibold">Your courses</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Status, lesson count, and learner enrollment at a glance.</p>
            </div>
            <button className="btn btn-primary btn-sm flex-shrink-0" onClick={() => nav('/courses/new')}>
              <Plus size={14} /> Create course
            </button>
          </div>

          {instructorCoursesQuery.isLoading ? (
            <div className="grid md:grid-cols-2 gap-3" aria-label="Loading your courses">
              {[0, 1].map((item) => (
                <div key={item} className="card-sm h-32 animate-pulse bg-zinc-100 dark:bg-zinc-800" />
              ))}
            </div>
          ) : instructorCoursesQuery.isError ? (
            <div className="card-sm flex items-center justify-between gap-3" role="alert">
              <p className="text-sm text-red-600 dark:text-red-400">Could not load your courses.</p>
              <button className="btn btn-secondary btn-sm" onClick={() => instructorCoursesQuery.refetch()}>
                Try again
              </button>
            </div>
          ) : instructorCourses.length ? (
            <div className="grid md:grid-cols-2 gap-3">
              {instructorCourses.map((course) => (
                <article key={course.id} className="card-sm flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold truncate">{course.title}</h3>
                      <p className="text-xs text-zinc-400 mt-1">{course.category || 'General'}</p>
                    </div>
                    <StatusBadge status={course.status} />
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={14} aria-hidden="true" />
                      {course.lesson_count ?? 0} lessons
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UsersRound size={14} aria-hidden="true" />
                      {course.enrollment_count ?? 0} learners
                    </span>
                  </div>

                  <div className="flex items-center gap-2 border-t border-zinc-100 dark:border-zinc-700 pt-3">
                    <button className="btn btn-secondary btn-sm" onClick={() => nav(`/courses/${course.id}`)}>
                      Open course <ArrowUpRight size={13} />
                    </button>
                    {course.status === 'archived' && (
                      <button
                        className="btn btn-secondary btn-sm"
                        disabled={restoreCourse.isPending}
                        onClick={() => restoreCourse.mutate(course.id)}
                      >
                        <RotateCcw size={13} />
                        {restoreCourse.isPending && restoreCourse.variables === course.id
                          ? 'Restoring…'
                          : 'Restore to draft'}
                      </button>
                    )}
                    <button className="btn btn-ghost btn-sm" onClick={() => nav(`/courses/${course.id}/stats`)}>
                      View learners
                    </button>
                  </div>
                  {restoreCourse.isError && restoreCourse.variables === course.id && (
                    <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                      {restoreCourse.error.response?.data?.detail ?? 'Could not restore course. Please try again.'}
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="card-sm py-8 text-center">
              <p className="text-sm font-medium">You haven’t created any courses yet.</p>
              <p className="text-xs text-zinc-400 mt-1">Create your first course to start building your learning catalog.</p>
            </div>
          )}
        </section>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Completions — last 8 weeks</h2>
            <span className="tag tag-indigo text-[11px]">date_trunc SQL</span>
          </div>
          {chartData.length ? <CompletionsChart data={chartData} /> : (
            <p className="py-12 text-center text-sm text-zinc-400">No recent completions.</p>
          )}
        </div>

        <div className="card">
          <h2 className="text-sm font-semibold mb-4">Overall completion rate</h2>
          <p className="text-3xl font-semibold">{completionRate}%</p>
          <div className="prog-track mt-3">
            <div className="prog-fill" style={{ width: `${completionRate}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}