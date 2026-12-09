import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle, TrendingUp, Award } from 'lucide-react'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import AlertItem from '../../components/alerts/AlertItem'
import { getDashboard } from '../../api/dashboard'
import { getAlerts } from '../../api/alerts'
import { useAlertStore } from '../../store/alertStore'
import { useAuth } from '../../hooks/useAuth'

export default function DashboardPage() {
  const { user } = useAuth()
  const setAlerts = useAlertStore((s) => s.setAlerts)
  const alerts    = useAlertStore((s) => s.alerts)
  const isLearner = user?.role === 'learner'

  const { data: dashboard } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getDashboard().then((r) => r.data),
  })
  useQuery({
    queryKey: ['alerts'],
    queryFn: () => getAlerts().then((r) => { setAlerts(r.data); return r.data }),
    enabled: isLearner,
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

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Good morning, {user?.full_name?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="text-sm text-zinc-400 mt-0.5">Here's your learning overview.</p>
      </div>

      {/* Inactivity alerts */}
      {isLearner && alerts.length > 0 && (
        <div className="flex flex-col gap-2" aria-live="polite">
          {alerts.map((a) => <AlertItem key={a.enrollment_id} alert={a} />)}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label={isLearner ? 'Enrolled' : 'Enrollments'} value={enrolled} icon={BookOpen} accent="indigo" />
        <StatCard label="Completed" value={completed} icon={CheckCircle} accent="emerald" />
        <StatCard label={isLearner ? 'In progress' : 'Active learners'} value={inProgress} icon={TrendingUp} accent="amber" />
        <StatCard label={isLearner ? 'Lessons done' : 'Completion rate'} value={isLearner ? activityCount : `${completionRate}%`} icon={Award} accent="zinc" />
      </div>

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