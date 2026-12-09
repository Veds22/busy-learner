import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { BookOpen, TriangleAlert } from 'lucide-react'
import { myEnrolled } from '../../api/enrollments'
import { getCourse } from '../../api/courses'
import { getProgress } from '../../api/progress'
import { getLessons } from '../../api/lessons'
import StatusBadge from '../../components/courses/StatusBadge'
import { pct, fmtRelative } from '../../utils/formatDate'
import { getResumeLessonId } from '../../utils/courseProgress'

export default function MyCoursesPage() {
  const nav = useNavigate()
  const { data, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: async () => {
      const { data: enrollments } = await myEnrolled()
      return Promise.all(enrollments.map(async (enrollment) => {
        const [courseResponse, progressResponse, lessonsResponse] = await Promise.all([
          getCourse(enrollment.course_id),
          getProgress(enrollment.id),
          getLessons(enrollment.course_id),
        ])
        const progress = progressResponse.data
        const resumeLessonId = getResumeLessonId(
          lessonsResponse.data,
          progress.completions,
        )
        return {
          ...enrollment,
          course_title: courseResponse.data.title,
          completed: progress.completed_lessons,
          total: progress.total_lessons,
          resume_lesson_id: resumeLessonId,
          last_activity_at: enrollment.last_activity_at,
        }
      }))
    },
  })
  const courses = data ?? []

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
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
          <table className="tbl min-w-[700px]" aria-label="My enrolled courses">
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
                  <tr key={c.id}>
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
                    <td><StatusBadge status={c.progress} /></td>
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
                          {c.last_activity_at ? fmtRelative(c.last_activity_at) : '—'}
                        </span>
                        {c.progress !== 'completed' && c.last_activity_at
                          && Date.now() - new Date(c.last_activity_at).getTime() > 14 * 86400000 && (
                          <span className="tag tag-amber text-[11px] flex items-center gap-1">
                            <TriangleAlert size={10} /> Inactive
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${c.progress === 'completed' ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => nav(
                          c.resume_lesson_id
                            ? `/courses/${c.course_id}/lessons/${c.resume_lesson_id}`
                            : `/courses/${c.course_id}`,
                        )}
                      >
                        {c.progress === 'completed' ? 'Review' : 'Resume'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}