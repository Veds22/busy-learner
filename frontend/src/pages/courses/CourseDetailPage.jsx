import React from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Users, BookOpen, BarChart2, ArrowUp, ArrowDown } from 'lucide-react'
import { useCourse, usePublishCourse, useArchiveCourse } from '../../hooks/useCourses'
import StatusBadge from '../../components/courses/StatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { enroll, myEnrolled } from '../../api/enrollments'
import { getLessons, reorderLessons } from '../../api/lessons'
import { getProgress } from '../../api/progress'
import { getResumeLessonId } from '../../utils/courseProgress'

export default function CourseDetailPage() {
  const { id }             = useParams()
  const nav                = useNavigate()
  const queryClient        = useQueryClient()
  const { user, isInstructor } = useAuth()
  const { data: course, isLoading } = useCourse(id)
  const canManageCourse = isInstructor && course?.instructor_id === user?.id
  const {
    data: enrollments = [],
    isLoading: enrollmentsLoading,
    isError: enrollmentsError,
  } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: () => myEnrolled().then((response) => response.data),
  })
  const { data: lessons = [], isLoading: lessonsLoading } = useQuery({
    queryKey: ['lessons', id],
    queryFn: () => getLessons(id).then((response) => response.data),
    enabled: !!id,
  })
  const publish            = usePublishCourse()
  const archive            = useArchiveCourse()
  const reorder = useMutation({
    mutationFn: (lessonIds) => reorderLessons(id, lessonIds),
    onSuccess: (response) => {
      queryClient.setQueryData(['lessons', id], response.data)
    },
  })
  const enrollment = enrollments.find((item) => item.course_id === id)
  const {
    data: progress,
    isLoading: progressLoading,
    isError: progressError,
  } = useQuery({
    queryKey: ['progress', enrollment?.id],
    queryFn: () => getProgress(enrollment.id).then((response) => response.data),
    enabled: !!enrollment,
  })
  const resumeLessonId = getResumeLessonId(lessons, progress?.completions)
  function moveLesson(index, direction) {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= lessons.length || reorder.isPending) return

    const orderedLessons = [...lessons]
    const [movedLesson] = orderedLessons.splice(index, 1)
    orderedLessons.splice(targetIndex, 0, movedLesson)
    reorder.mutate(orderedLessons.map((lesson) => lesson.id))
  }

  const enrollmentMutation = useMutation({
    mutationFn: () => enroll(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-enrollments'] }),
        queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
        queryClient.invalidateQueries({ queryKey: ['courses'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ])
      nav('/my-courses')
    },
  })

  if (isLoading) return <div className="animate-pulse h-64 bg-zinc-100 dark:bg-zinc-800 rounded-xl" />
  if (!course)   return <p className="text-zinc-400">Course not found.</p>

  const canPublish = course.status === 'draft' && lessons.length > 0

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
              {canManageCourse && course.status === 'published' && (
                <button className="tag tag-indigo cursor-pointer hover:opacity-80" onClick={() => nav(`/courses/${id}/stats`)}>
                  <BarChart2 size={11} /> Stats & learners
                </button>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight">{course.title}</h1>
            <p className="text-sm text-zinc-400 mt-1">{course.description}</p>
            <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
              <span className="flex items-center gap-1.5"><BookOpen size={14} /> {lessons.length} lessons</span>
              {course.enrollment_count != null && (
                <span className="flex items-center gap-1.5"><Users size={14} /> {course.enrollment_count} enrolled</span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {canManageCourse && (
              <>
                {canPublish && (
                  <button
                    className="btn btn-emerald btn-sm"
                    disabled={publish.isPending}
                    onClick={() => publish.mutate(id)}
                  >
                    {publish.isPending ? 'Publishing…' : 'Publish'}
                  </button>
                )}
                {publish.isError && (
                  <p className="text-sm text-red-600" role="alert">
                    {publish.error.response?.data?.detail ?? 'Could not publish course. Please try again.'}
                  </p>
                )}
                {!canPublish && course.status === 'draft' && (
                  <span className="tag tag-amber text-xs">Add lessons to publish</span>
                )}
                {course.status === 'published' && (
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={archive.isPending}
                    onClick={() => archive.mutate(id)}
                  >
                    {archive.isPending ? 'Archiving…' : 'Archive'}
                  </button>
                )}
              </>
            )}
            {enrollmentMutation.isError && (
              <p className="text-sm text-red-600" role="alert">
                {enrollmentMutation.error.response?.data?.detail ?? 'Enrollment failed. Please try again.'}
              </p>
            )}
            {enrollmentsError && (
              <p className="text-sm text-red-600" role="alert">
                Could not check your enrollment. Refresh the page and try again.
              </p>
            )}
            {enrollment && progressError && (
              <p className="text-sm text-red-600" role="alert">
                Could not load your course progress. Please try again.
              </p>
            )}
            {enrollment ? (
              <button
                className="btn btn-primary"
                disabled={lessonsLoading || progressLoading || progressError}
                onClick={() => nav(
                  resumeLessonId
                    ? `/courses/${id}/lessons/${resumeLessonId}`
                    : `/courses/${id}`,
                )}
              >
                {enrollment.progress === 'completed' ? 'Review course' : 'Continue learning'}
              </button>
            ) : course.status === 'published' ? (
              <button
                className="btn btn-primary"
                disabled={enrollmentsLoading || enrollmentsError || enrollmentMutation.isPending}
                onClick={() => enrollmentMutation.mutate()}
              >
                {enrollmentMutation.isPending ? 'Enrolling…' : 'Enroll now'}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Lessons list preview */}
      <div className="card">
        <h2 className="text-sm font-semibold mb-4">Lessons</h2>
        {reorder.isError && (
          <p className="mb-3 text-sm text-red-600" role="alert">
            {reorder.error.response?.data?.detail ?? 'Could not change lesson order. Please try again.'}
          </p>
        )}
        {lessons.length ? (
          <ol className="space-y-2">
            {lessons.map((l, i) => (
              <li key={l.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer transition-all"
                onClick={() => nav(`/courses/${id}/lessons/${l.id}`)}
              >
                <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xs font-semibold flex-shrink-0">{i + 1}</span>
                <span className="text-sm font-medium flex-1">{l.title}</span>
                {l.duration_secs && <span className="text-xs text-zinc-400">{Math.ceil(l.duration_secs / 60)} min</span>}
                {canManageCourse && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      aria-label={`Move ${l.title} up`}
                      title="Move up"
                      disabled={i === 0 || reorder.isPending}
                      onClick={(event) => {
                        event.stopPropagation()
                        moveLesson(i, -1)
                      }}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon btn-sm"
                      aria-label={`Move ${l.title} down`}
                      title="Move down"
                      disabled={i === lessons.length - 1 || reorder.isPending}
                      onClick={(event) => {
                        event.stopPropagation()
                        moveLesson(i, 1)
                      }}
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-zinc-400">No lessons yet.</p>
        )}
        {canManageCourse && (
          <button className="btn btn-secondary btn-sm mt-4" onClick={() => nav(`/courses/${id}/lessons/new/edit`)}>
            + Add lesson
          </button>
        )}
      </div>
    </div>
  )
}