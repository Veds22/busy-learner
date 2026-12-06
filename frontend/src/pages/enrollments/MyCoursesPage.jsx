import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Clock, CheckCircle2, TriangleAlert } from 'lucide-react'
import { myEnrolled } from '../../api/enrollments'
import StatusBadge from '../../components/courses/StatusBadge'
import { pct, fmtRelative } from '../../utils/formatDate'

const MOCK = [
  { course_id: 1, course_title: 'Intro to Python',    status: 'in_progress', completed: 7,  total: 10, last_progress_at: new Date(Date.now() - 14 * 86400000).toISOString(), inactive: true  },
  { course_id: 2, course_title: 'SQL for Beginners',  status: 'in_progress', completed: 3,  total: 12, last_progress_at: new Date(Date.now() - 3  * 86400000).toISOString(), inactive: false },
  { course_id: 3, course_title: 'React Fundamentals', status: 'completed',   completed: 9,  total: 9,  last_progress_at: new Date(Date.now() - 7  * 86400000).toISOString(), inactive: false },
]

export default function MyCoursesPage() {
  const nav = useNavigate()
  const { data, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn:  () => myEnrolled().then(r => r.data),
  })
  const courses = data ?? MOCK

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">My courses</h1>
        <span className="text-sm text-zinc-400">{courses.length} enrolled</span>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-24 animate-pulse bg-zinc-100 dark:bg-zinc-800 rounded-xl" />)}
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="tbl" aria-label="My enrolled courses">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Status</th>
                <th scope="col">Progress</th>
                <th scope="col">Last activity</th>
                <th scope="col"></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => {
                const p = pct(c.completed, c.total)
                return (
                  <tr key={c.course_id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0">
                          <BookOpen size={16} className="text-brand-600 dark:text-brand-300" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{c.course_title}</p>
                          <p className="text-xs text-zinc-400">{c.total} lessons</p>
                        </div>
                      </div>
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <div className="w-32">
                        <div className="prog-track mb-1">
                          <div className="prog-fill" style={{ width: `${p}%` }} />
                        </div>
                        <p className="text-xs text-zinc-400">{c.completed}/{c.total}</p>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-zinc-500">
                          {c.last_progress_at ? fmtRelative(c.last_progress_at) : '—'}
                        </span>
                        {c.inactive && (
                          <span className="tag tag-amber text-[11px] flex items-center gap-1">
                            <TriangleAlert size={10} /> Inactive
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${c.status === 'completed' ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => nav(`/courses/${c.course_id}`)}
                      >
                        {c.status === 'completed' ? 'Review' : 'Resume'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}