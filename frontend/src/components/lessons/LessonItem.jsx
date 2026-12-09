import React from 'react'
import { Check, Lock, PlayCircle } from 'lucide-react'
import clsx from 'clsx'

export default function LessonItem({ lesson, displayPosition, isCurrent, isCompleted, isLocked, onClick }) {
  return (
    <button
      className={clsx(
        'flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm transition-all text-left',
        isCurrent  && 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300',
        !isCurrent && 'hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300',
        isLocked   && 'opacity-50 cursor-not-allowed',
      )}
      onClick={onClick}
      disabled={isLocked}
      aria-current={isCurrent ? 'true' : undefined}
      aria-label={`${lesson.title}${isCompleted ? ', completed' : ''}${isLocked ? ', locked' : ''}`}
    >
      <div className={clsx(
        'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-semibold border',
        isCompleted ? 'bg-emerald-500 border-emerald-500 text-white' :
        isCurrent   ? 'bg-brand-600 border-brand-600 text-white' :
                      'border-zinc-300 dark:border-zinc-600 text-zinc-400',
      )} aria-hidden="true">
        {isCompleted ? <Check size={11} /> : isLocked ? <Lock size={10} /> : (displayPosition ?? lesson.position)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="truncate font-medium text-[13px]">{lesson.title}</p>
        {lesson.duration_secs && (
          <p className="text-[11px] text-zinc-400">{Math.ceil(lesson.duration_secs / 60)} min</p>
        )}
      </div>
      {isCurrent && !isCompleted && <PlayCircle size={14} className="flex-shrink-0 text-brand-500" aria-hidden="true" />}
    </button>
  )
}