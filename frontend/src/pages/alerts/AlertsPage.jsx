import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { TriangleAlert, CheckCircle2 } from 'lucide-react'
import { getAlerts } from '../../api/alerts'
import AlertItem from '../../components/alerts/AlertItem'
import { useAlertStore } from '../../store/alertStore'

export default function AlertsPage() {
  const setAlerts = useAlertStore(s => s.setAlerts)
  const alerts    = useAlertStore(s => s.alerts)

  useQuery({
    queryKey: ['alerts'],
    queryFn:  () => getAlerts().then(r => { setAlerts(r.data); return r.data }),
    refetchOnMount: 'always',
    onSuccess: setAlerts,
  })

  const displayed = alerts

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
          <TriangleAlert size={18} className="text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Inactivity alerts</h1>
          <p className="text-sm text-zinc-400">Courses with no progress in 14+ days</p>
        </div>
      </div>

      {displayed.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-12 text-center">
          <CheckCircle2 size={32} className="text-emerald-500" />
          <p className="font-medium">All caught up!</p>
          <p className="text-sm text-zinc-400">No inactivity alerts. Keep learning!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {displayed.map(a => <AlertItem key={a.enrollment_id} alert={a} />)}
        </div>
      )}

      <div className="card-sm">
        <p className="text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-500">How this works:</strong> Alerts are computed server-side using the query:
          <code className="ml-1 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-1 text-[11px]">
            last_activity_at &lt; now()-14d AND alert_dismissed = false
          </code>
        </p>
      </div>
    </div>
  )
}