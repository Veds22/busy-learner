import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Trash2, Users } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import StatusBadge from '../../components/courses/StatusBadge'
import { getCourseEnrollments, removeCourseEnrollment } from '../../api/enrollments'
import { getCourseStats } from '../../api/stats'
import CompletionsChart from '../../components/dashboard/CompletionsChart'

export default function CourseStatsPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const queryClient = useQueryClient()
  const [learnerSearch, setLearnerSearch] = useState('')
  const [emailQuery, setEmailQuery] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setEmailQuery(learnerSearch.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [learnerSearch])
  const { data, isLoading } = useQuery({
    queryKey: ['course-stats', id],
    queryFn: () => getCourseStats(id).then(r => r.data),
  })
  const learnersQuery = useQuery({
    queryKey: ['course-enrollments', id, emailQuery],
    queryFn: () => getCourseEnrollments(id, emailQuery).then((response) => response.data),
    enabled: !!id,
  })
  const removeLearner = useMutation({
    mutationFn: (enrollmentId) => removeCourseEnrollment(id, enrollmentId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['course-enrollments', id] }),
        queryClient.invalidateQueries({ queryKey: ['course-stats', id] }),
        queryClient.invalidateQueries({ queryKey: ['instructor-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['my-enrollments'] }),
        queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
      ])
    },
  })
  const learners = learnersQuery.data ?? []

  function kickOut(learner) {
    const confirmed = window.confirm(
      `Remove ${learner.learner_name} from this course? Their course progress will also be deleted.`,
    )
    if (confirmed) removeLearner.mutate(learner.id)
  }

  return (
    <div className="max-w-4xl space-y-5">
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}><ArrowLeft size={14} /> Back</button>
      <h1 className="text-xl font-semibold tracking-tight">Course stats & learners</h1>
      {isLoading ? <div className="animate-pulse h-48 bg-zinc-100 dark:bg-zinc-800 rounded-xl" /> : (
        <div className="card">
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="text-center"><p className="text-2xl font-semibold">{data?.total_enrollments ?? 0}</p><p className="text-xs text-zinc-400 mt-1">Enrolled</p></div>
            <div className="text-center"><p className="text-2xl font-semibold">{data?.completed ?? 0}</p><p className="text-xs text-zinc-400 mt-1">Completed</p></div>
            <div className="text-center"><p className="text-2xl font-semibold">{data?.completion_rate ?? '—'}%</p><p className="text-xs text-zinc-400 mt-1">Rate</p></div>
          </div>
          <h2 className="text-sm font-semibold mb-3">Weekly lesson completions</h2>
          <CompletionsChart data={data?.weekly_completions ?? []} />
        </div>
      )}

      <section className="card space-y-4" aria-labelledby="course-learners-heading">
        <div className="flex items-start gap-3">
          <Users size={18} className="mt-0.5 text-zinc-400" aria-hidden="true" />
          <div>
            <h2 id="course-learners-heading" className="text-sm font-semibold">Enrolled learners</h2>
            <p className="mt-1 text-xs text-zinc-400">Remove access from this course. Removed learners’ progress is deleted.</p>
          </div>
          <span className="ml-auto text-sm text-zinc-400">
            {learnersQuery.isSuccess ? learners.length : '—'}
          </span>
        </div>

        {removeLearner.isError && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {removeLearner.error.response?.data?.detail ?? 'Could not remove learner. Please try again.'}
          </p>
        )}

        <label className="block max-w-md">
          <span className="sr-only">Search enrolled learners by email</span>
          <input
            type="search"
            className="field"
            placeholder="Search enrolled learners by email"
            value={learnerSearch}
            onChange={(event) => setLearnerSearch(event.target.value)}
          />
        </label>

        {learnersQuery.isLoading ? (
          <div className="h-24 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-700" aria-label="Loading learners" />
        ) : learnersQuery.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3" role="alert">
            <p className="text-sm text-red-600 dark:text-red-400">Could not load enrolled learners.</p>
            <button className="btn btn-secondary btn-sm" onClick={() => learnersQuery.refetch()}>Try again</button>
          </div>
        ) : learners.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-400">
            {emailQuery ? 'No enrolled learners match that email.' : 'No learners are enrolled yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]" aria-label="Enrolled learners">
              <thead>
                <tr>
                  <th scope="col">Learner</th>
                  <th scope="col">Progress</th>
                  <th scope="col">Enrolled</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {learners.map((learner) => (
                  <tr key={learner.id}>
                    <td>
                      <p className="font-medium">{learner.learner_name}</p>
                      <p className="text-xs text-zinc-400">{learner.learner_email}</p>
                    </td>
                    <td><StatusBadge status={learner.progress} /></td>
                    <td className="whitespace-nowrap text-xs text-zinc-400">
                      {new Date(learner.enrolled_at).toLocaleDateString()}
                    </td>
                    <td className="text-right">
                      <button
                        className="btn btn-secondary btn-sm text-red-600 dark:text-red-400"
                        disabled={removeLearner.isPending}
                        onClick={() => kickOut(learner)}
                        aria-label={`Remove ${learner.learner_name} from course`}
                      >
                        <Trash2 size={13} />
                        {removeLearner.isPending && removeLearner.variables === learner.id
                          ? 'Removing…'
                          : 'Remove'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}