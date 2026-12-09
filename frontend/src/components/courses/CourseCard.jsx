import React from 'react'
import { useNavigate } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import { pct } from '../../utils/formatDate'

const GRADIENTS = {
  python:  'from-indigo-900 to-brand-600',
  sql:     'from-emerald-900 to-emerald-600',
  react:   'from-cyan-900 to-cyan-600',
  default: 'from-zinc-800 to-zinc-600',
}

export default function CourseCard({ course, progress }) {
  const nav      = useNavigate()
  const done     = progress?.completed_lessons ?? 0
  const total    = course.lesson_count ?? 0
  const enrolled = progress !== undefined
  const pctDone  = pct(done, total)

  const gradient = Object.keys(GRADIENTS).find((k) =>
    course.title?.toLowerCase().includes(k),
  ) ?? 'default'

  return (
    <article
      className="card-sm flex flex-col gap-3 cursor-pointer hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-md transition-all"
      onClick={() => nav(`/courses/${course.id}`)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && nav(`/courses/${course.id}`)}
      aria-label={`${course.title} course`}
    >
      {/* Thumbnail */}
      <div className={`h-24 rounded-lg bg-gradient-to-br ${GRADIENTS[gradient]} flex items-center justify-center text-4xl select-none`} aria-hidden="true">
        {course.emoji ?? '📚'}
      </div>

      {/* Meta */}
      <div className="flex items-start justify-between gap-2">
        <StatusBadge status={course.status} />
        <span className="text-xs text-zinc-400">{total} lessons</span>
      </div>

      <div>
        <p className="text-[11px] font-medium uppercase tracking-wide text-brand-600 dark:text-brand-300">
          {course.category || 'General'}
        </p>
        <h3 className="text-sm font-semibold leading-snug">{course.title}</h3>
        <p className="text-xs text-zinc-400 mt-0.5">{course.instructor_name}</p>
      </div>

      {enrolled && total > 0 && (
        <div>
          <div className="prog-track">
            <div className="prog-fill" style={{ width: `${pctDone}%` }} />
          </div>
          <p className="text-xs text-zinc-400 mt-1">{pctDone}% · {done}/{total} lessons</p>
        </div>
      )}

      <button
        className={`btn btn-sm w-full justify-center ${enrolled ? 'btn-secondary' : 'btn-primary'}`}
        onClick={(e) => { e.stopPropagation(); nav(`/courses/${course.id}`) }}
      >
        {enrolled ? (pctDone === 100 ? 'Review' : 'Resume') : 'View course'}
      </button>
    </article>
  )
}