import React from 'react'
import { TriangleAlert, X, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fmtRelative } from '../../utils/formatDate'
import { dismissAlert } from '../../api/alerts'
import { useAlertStore } from '../../store/alertStore'

export default function AlertItem({ alert }) {
  const dismiss = useAlertStore((s) => s.dismiss)
  const nav     = useNavigate()

  async function handleDismiss(e) {
    e.stopPropagation()
    await dismissAlert(alert.enrollment_id)
    dismiss(alert.enrollment_id)
  }

  return (
    <div className="alert alert-amber items-start">
      <TriangleAlert size={16} className="flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">No progress in 14+ days</p>
        <p className="text-xs mt-0.5">
          <strong>{alert.course_title}</strong>
          {alert.last_activity_at && ` · last active ${fmtRelative(alert.last_activity_at)}`}
        </p>
      </div>
      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
        <button
          className="btn btn-sm bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-200 dark:hover:bg-amber-800"
          onClick={() => nav(`/courses/${alert.course_id}`)}
          aria-label={`Resume ${alert.course_title}`}
        >
          Resume <ArrowRight size={12} />
        </button>
        <button className="btn btn-ghost btn-icon-sm" onClick={handleDismiss} aria-label="Dismiss alert">
          <X size={13} />
        </button>
      </div>
    </div>
  )
}