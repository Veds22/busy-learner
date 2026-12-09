import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Eye } from 'lucide-react'
import { getCourse } from '../../api/courses'
import { createLesson, getLesson, updateLesson } from '../../api/lessons'
import { useAuth } from '../../hooks/useAuth'
import LessonResourceManager from '../../components/lessons/LessonResourceManager'

export default function LessonEditorPage() {
  const { courseId, lessonId } = useParams()
  const nav  = useNavigate()
  const queryClient = useQueryClient()
  const { user, isInstructor } = useAuth()
  const isNew = lessonId === 'new'
  const [form, setForm] = useState({ title: '', content: '', position: 1 })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const {
    data: course,
    isLoading: loadingCourse,
    isError: loadingCourseError,
  } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => getCourse(courseId).then((response) => response.data),
    enabled: !!courseId && isInstructor,
  })
  const canManage = isInstructor && course?.instructor_id === user?.id
  const {
    data: existingLesson,
    isLoading: loadingLesson,
    isError: loadingLessonError,
  } = useQuery({
    queryKey: ['lesson', courseId, lessonId],
    queryFn: () => getLesson(courseId, lessonId).then((response) => response.data),
    enabled: canManage && !isNew,
  })

  useEffect(() => {
    if (existingLesson) {
      setForm({
        title: existingLesson.title,
        content: existingLesson.content ?? '',
        position: existingLesson.position,
      })
    }
  }, [existingLesson])

  const F = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setSaveError(null)
    setSaveSuccess(false)
    try {
      const response = isNew
        ? await createLesson(courseId, { ...form, position: Number(form.position) })
        : await updateLesson(courseId, lessonId, { title: form.title, content: form.content })
      const lesson = response.data
      queryClient.setQueryData(['lesson', courseId, lesson.id], lesson)
      queryClient.setQueryData(['lessons', courseId], (lessons = []) => [
        ...lessons.filter((item) => item.id !== lesson.id),
        lesson,
      ].sort((a, b) => a.position - b.position))
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
        queryClient.invalidateQueries({ queryKey: ['lesson', courseId, lesson.id] }),
      ])
      if (isNew) {
        nav(`/courses/${courseId}/lessons/${lesson.id}/edit`, { replace: true })
      } else {
        setSaveSuccess(true)
      }
    } catch (error) {
      setSaveError(error.response?.data?.detail ?? 'Could not save lesson. Please try again.')
    } finally { setSaving(false) }
  }

  if (!isInstructor) return <Navigate to={`/courses/${courseId}`} replace />
  if (loadingCourse || (!isNew && loadingLesson)) {
    return <p className="text-sm text-zinc-400">Loading lesson editor…</p>
  }
  if (loadingCourseError) {
    return <p className="text-sm text-red-600" role="alert">Could not load this course.</p>
  }
  if (!canManage) return <Navigate to={`/courses/${courseId}`} replace />
  if (!isNew && loadingLessonError) {
    return <p className="text-sm text-red-600" role="alert">Could not load this lesson.</p>
  }

  return (
    <div className="grid max-w-6xl items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}>
            <ArrowLeft size={14} /> Back
          </button>
          {!isNew && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => nav(`/courses/${courseId}/lessons/${lessonId}`)}
            >
              <Eye size={14} /> View lesson
            </button>
          )}
        </div>
        <h1 className="text-xl font-semibold">{isNew ? 'Add lesson' : 'Edit lesson'}</h1>
        <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
          {saveError && <p className="text-sm text-red-600" role="alert">{saveError}</p>}
          {saveSuccess && <p className="text-sm text-emerald-600" role="status">Lesson saved.</p>}
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="l-title">Lesson title</label>
            <input id="l-title" required className="field" placeholder="e.g. Introduction to Functions" {...F('title')} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="l-content">Lesson notes (Markdown)</label>
            <textarea id="l-content" rows={12} className="field resize-y font-mono text-xs" placeholder="## Lesson content…" {...F('content')} />
          </div>
          {isNew && <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="l-pos">Position</label>
            <input id="l-pos" type="number" min={1} className="field w-24" {...F('position')} />
          </div>}
          <button type="submit" className="btn btn-primary justify-center" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create lesson' : 'Save changes'}
          </button>
        </form>
      </div>
      <LessonResourceManager courseId={courseId} lessonId={lessonId} canManage={canManage} />
    </div>
  )
}