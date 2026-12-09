import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Sparkles, X, BookOpen, GraduationCap } from 'lucide-react'
import AIChat from './AIChat'
import clsx from 'clsx'
import { getCourse } from '../../api/courses'
import { getLessons } from '../../api/lessons'
import { myEnrolled } from '../../api/enrollments'
import { useAuthStore } from '../../store/authStore'

const MODES = [
  { id: 'recommend', label: 'Recommend', Icon: GraduationCap },
  { id: 'lesson_qa', label: 'Lesson Q&A', Icon: BookOpen },
]

export default function AIWidget() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('recommend')
  const [selectedLessonId, setSelectedLessonId] = useState('')
  const userId = useAuthStore((state) => state.user?.id)
  const {
    data: enrolledCourses = [],
    isLoading: lessonsLoading,
    error: lessonsError,
  } = useQuery({
    queryKey: ['ai-lesson-picker', userId],
    enabled: open && mode === 'lesson_qa' && !!userId,
    queryFn: async () => {
      const { data: enrollments } = await myEnrolled()
      return Promise.all(enrollments.map(async (enrollment) => {
        const [courseResponse, lessonsResponse] = await Promise.all([
          getCourse(enrollment.course_id),
          getLessons(enrollment.course_id),
        ])
        return {
          courseId: enrollment.course_id,
          courseTitle: courseResponse.data.title,
          lessons: lessonsResponse.data,
        }
      }))
    },
  })
  const selectedCourse = enrolledCourses.find((course) =>
    course.lessons.some((lesson) => String(lesson.id) === selectedLessonId),
  )
  const selectedLesson = selectedCourse?.lessons.find(
    (lesson) => String(lesson.id) === selectedLessonId,
  )

  return (
    <>
      {/* Floating button */}
      <button
        className="fixed bottom-4 right-4 z-50 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-brand-600 text-white shadow-lg transition-all hover:scale-105 hover:bg-brand-700 active:scale-95 sm:bottom-6 sm:right-6"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        aria-expanded={open}
      >
        {open ? <X size={20} /> : <Sparkles size={20} />}
      </button>

      {/* Chat panel */}
      <div
        className={clsx(
          'fixed inset-x-3 bottom-20 z-40 flex h-[min(460px,80vh)] max-h-[calc(100dvh-6rem)] min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-800 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[460px] sm:w-[360px]',
          !open && 'hidden',
        )}
        role="dialog"
        aria-modal={open}
        aria-hidden={!open}
        aria-label="AI assistant"
      >
          {/* Header */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 flex-shrink-0">
            <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
              <Sparkles size={13} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">AI assistant</p>
              <p className="text-[11px] text-zinc-400">AI assistant · SSE streaming</p>
            </div>
            {/* Mode toggle */}
            <div className="flex gap-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg p-1">
              {MODES.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setMode(id)}
                  className={clsx(
                    'flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all',
                    mode === id
                      ? 'bg-white dark:bg-zinc-700 text-brand-700 dark:text-brand-300 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
                  )}
                  aria-pressed={mode === id}
                >
                  <Icon size={11} /> {label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'lesson_qa' && (
            <div className="flex-shrink-0 border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-700">
              <label className="grid gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Ask about a lesson
                <select
                  className="field py-1.5 text-sm"
                  value={selectedLessonId}
                  onChange={(event) => setSelectedLessonId(event.target.value)}
                  disabled={lessonsLoading || !!lessonsError}
                >
                  <option value="">
                    {lessonsLoading ? 'Loading your lessons…' : 'Select a lesson'}
                  </option>
                  {enrolledCourses.map((course) => (
                    <optgroup key={course.courseId} label={course.courseTitle}>
                      {course.lessons.map((lesson) => (
                        <option key={lesson.id} value={lesson.id}>{lesson.title}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {lessonsError && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
                  Could not load your lessons. Please try again.
                </p>
              )}
              {!lessonsLoading && !lessonsError && enrolledCourses.length === 0 && (
                <p className="mt-1 text-xs text-zinc-500">Enroll in a course to ask about its lessons.</p>
              )}
              {!lessonsLoading && !lessonsError && enrolledCourses.length > 0
                && enrolledCourses.every((course) => course.lessons.length === 0) && (
                <p className="mt-1 text-xs text-zinc-500">Your enrolled courses do not have lessons yet.</p>
              )}
            </div>
          )}

          {/* Chat */}
          <AIChat
            mode={mode}
            courseId={selectedCourse?.courseId}
            lessonId={selectedLesson?.id}
          />
      </div>
    </>
  )
}