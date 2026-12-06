import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle, TrendingUp, Award } from 'lucide-react'
import StatCard from '../../components/dashboard/StatCard'
import CompletionsChart from '../../components/dashboard/CompletionsChart'
import EnrollmentBreakdown from '../../components/dashboard/EnrollmentBreakdown'
import AlertItem from '../../components/alerts/AlertItem'
import { getDashboardStats, getWeeklyChart } from '../../api/dashboard'
import { getAlerts } from '../../api/alerts'
import { useAlertStore } from '../../store/alertStore'
import { useAuth } from '../../hooks/useAuth'

export default function DashboardPage() {
  const { user } = useAuth()
  const setAlerts = useAlertStore((s) => s.setAlerts)
  const alerts    = useAlertStore((s) => s.alerts)

  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => getDashboardStats().then((r) => r.data),
  })
  const { data: chartData } = useQuery({
    queryKey: ['weekly-chart'],
    queryFn: () => getWeeklyChart().then((r) => r.data),
  })
  useQuery({
    queryKey: ['alerts'],
    queryFn:  () => getAlerts().then((r) => { setAlerts(r.data); return r.data }),
  })

  const MOCK_STATS = { enrolled: 4, completed: 2, in_progress: 2, lessons_done: 37 }
  const s = stats ?? MOCK_STATS

  const MOCK_COURSES = [
    { id: 1, title: 'Intro to Python',   enrolled: 48, completions: 21 },
    { id: 2, title: 'SQL for Beginners', enrolled: 37, completions: 14 },
    { id: 3, title: 'React Fundamentals',enrolled: 29, completions: 9  },
  ]

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Good morning, {user?.name?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="text-sm text-zinc-400 mt-0.5">Here's your learning overview.</p>
      </div>

      {/* Inactivity alerts */}
      {alerts.length > 0 && (
        <div className="flex flex-col gap-2" aria-live="polite">
          {alerts.map((a) => <AlertItem key={a.enrollment_id} alert={a} />)}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Enrolled"     value={s.enrolled}     delta="1 this month"  deltaUp icon={BookOpen}    accent="indigo"  />
        <StatCard label="Completed"    value={s.completed}    delta="2 this month"  deltaUp icon={CheckCircle} accent="emerald" />
        <StatCard label="In progress"  value={s.in_progress}                                icon={TrendingUp}  accent="amber"  />
        <StatCard label="Lessons done" value={s.lessons_done} delta="8 this week"   deltaUp icon={Award}       accent="zinc"   />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Completions — last 8 weeks</h2>
            <span className="tag tag-indigo text-[11px]">date_trunc SQL</span>
          </div>
          <CompletionsChart data={chartData} />
        </div>

        {/* Breakdown */}
        <div className="card">
          <h2 className="text-sm font-semibold mb-4">Completion rate by course</h2>
          <EnrollmentBreakdown courses={MOCK_COURSES} />
        </div>
      </div>
    </div>
  )
}