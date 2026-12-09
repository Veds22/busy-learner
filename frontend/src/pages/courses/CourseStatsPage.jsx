import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { getCourseStats } from '../../api/stats'
import CompletionsChart from '../../components/dashboard/CompletionsChart'

export default function CourseStatsPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data, isLoading } = useQuery({
    queryKey: ['course-stats', id],
    queryFn: () => getCourseStats(id).then(r => r.data),
  })

  return (
    <div className="max-w-2xl space-y-5">
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}><ArrowLeft size={14} /> Back</button>
      <h1 className="text-xl font-semibold tracking-tight">Course stats</h1>
      {isLoading ? <div className="animate-pulse h-48 bg-zinc-100 dark:bg-zinc-800 rounded-xl" /> : (
        <div className="card">
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center"><p className="text-2xl font-semibold">{data?.total_enrollments ?? 0}</p><p className="text-xs text-zinc-400 mt-1">Enrolled</p></div>
            <div className="text-center"><p className="text-2xl font-semibold">{data?.completed ?? 0}</p><p className="text-xs text-zinc-400 mt-1">Completed</p></div>
            <div className="text-center"><p className="text-2xl font-semibold">{data?.completion_rate ?? '—'}%</p><p className="text-xs text-zinc-400 mt-1">Rate</p></div>
          </div>
          <h2 className="text-sm font-semibold mb-3">Weekly lesson completions</h2>
          <CompletionsChart data={data?.weekly_completions ?? []} />
        </div>
      )}
    </div>
  )
}