import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Users, BookOpen, BarChart2 } from 'lucide-react'
import { useCourse, usePublishCourse, useArchiveCourse } from '../../hooks/useCourses'
import StatusBadge from '../../components/courses/StatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { enroll } from '../../api/enrollments'

export default function CourseDetailPage() {
  const { id }             = useParams()
  const nav                = useNavigate()
  const { isInstructor }   = useAuth()
  const { data: course, isLoading } = useCourse(id)
  const publish            = usePublishCourse()
  const archive            = useArchiveCourse()

  if (isLoading) return <div className="animate-pulse h-64 bg-zinc-100 dark:bg-zinc-800 rounded-xl" />
  if (!course)   return <p className="text-zinc-400">Course not found.</p>

  const canPublish = course.status === 'draft' && course.lesson_count > 0

  return (
    <div className="max-w-3xl space-y-6">
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}>
        <ArrowLeft size={14} /> Back
      </button>

      <div className="card">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <StatusBadge status={course.status} />
              {isInstructor && course.status === 'published' && (
                <button className="tag tag-indigo cursor-pointer hover:opacity-80" onClick={() => nav(`/courses/${id}/stats`)}>
                  <BarChart2 size={11} /> View stats
                </button>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight">{course.title}</h1>
            <p className="text-sm text-zinc-400 mt-1">{course.description}</p>
            <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
              <span className="flex items-center gap-1.5"><BookOpen size={14} /> {course.lesson_count} lessons</span>
              <span className="flex items-center gap-1.5"><Users size={14} /> {course.enrollment_count} enrolled</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {isInstructor ? (
              <>
                {canPublish && (
                  <button className="btn btn-emerald btn-sm" onClick={() => publish.mutate(id)}>Publish</button>
                )}
                {!canPublish && course.status === 'draft' && (
                  <span className="tag tag-amber text-xs">Add lessons to publish</span>
                )}
                {course.status === 'published' && (
                  <button className="btn btn-secondary btn-sm" onClick={() => archive.mutate(id)}>Archive</button>
                )}
              </>
            ) : (
              <button className="btn btn-primary" onClick={() => enroll(id).then(() => nav(`/my-courses`))}>
                Enroll now
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lessons list preview */}
      <div className="card">
        <h2 className="text-sm font-semibold mb-4">Lessons</h2>
        {course.lessons?.length ? (
          <ol className="space-y-2">
            {course.lessons.map((l, i) => (
              <li key={l.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer transition-all"
                onClick={() => nav(`/courses/${id}/lessons/${l.id}`)}
              >
                <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xs font-semibold flex-shrink-0">{i + 1}</span>
                <span className="text-sm font-medium flex-1">{l.title}</span>
                {l.duration_secs && <span className="text-xs text-zinc-400">{Math.ceil(l.duration_secs / 60)} min</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-zinc-400">No lessons yet.</p>
        )}
        {isInstructor && (
          <button className="btn btn-secondary btn-sm mt-4" onClick={() => nav(`/courses/${id}/lessons/new/edit`)}>
            + Add lesson
          </button>
        )}
      </div>
    </div>
  )
}