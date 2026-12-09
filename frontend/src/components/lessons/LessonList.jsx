import React from 'react'
import LessonItem from './LessonItem'
import { pct } from '../../utils/formatDate'

export default function LessonList({ lessons = [], currentId, completedIds = [], onSelect }) {
  const done  = completedIds.length
  const total = lessons.length
  const p     = pct(done, total)

  return (
    <aside className="flex max-h-56 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800 lg:max-h-[calc(100dvh-7rem)]" aria-label="Lesson list">
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-700">
        <p className="text-xs font-medium text-zinc-400 uppercase tracking-wide mb-2">Lessons</p>
        <div className="prog-track mb-1">
          <div className="prog-fill" style={{ width: `${p}%` }} />
        </div>
        <p className="text-xs text-zinc-400">{done}/{total} completed</p>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {lessons.map((l, index) => (
          <LessonItem
            key={l.id}
            lesson={l}
            displayPosition={index + 1}
            isCurrent={l.id === currentId}
            isCompleted={completedIds.includes(l.id)}
            onClick={() => onSelect?.(l)}
          />
        ))}
      </div>
    </aside>
  )
}