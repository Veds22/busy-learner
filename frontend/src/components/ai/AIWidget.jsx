import React, { useState } from 'react'
import { Sparkles, X, BookOpen, GraduationCap } from 'lucide-react'
import AIChat from './AIChat'
import clsx from 'clsx'

const MODES = [
  { id: 'recommend', label: 'Recommend', Icon: GraduationCap },
  { id: 'lesson_qa', label: 'Lesson Q&A', Icon: BookOpen },
]

export default function AIWidget({ courseId, lessonId }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('recommend')

  return (
    <>
      {/* Floating button */}
      <button
        className="fixed bottom-6 right-6 w-13 h-13 w-[52px] h-[52px] rounded-full bg-brand-600 text-white flex items-center justify-center shadow-lg hover:bg-brand-700 transition-all hover:scale-105 active:scale-95 z-50"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close AI assistant' : 'Open AI assistant'}
        aria-expanded={open}
      >
        {open ? <X size={20} /> : <Sparkles size={20} />}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className="fixed bottom-24 right-6 w-[360px] h-[460px] flex flex-col bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl z-40 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="AI assistant"
        >
          {/* Header */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex-shrink-0">
            <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
              <Sparkles size={13} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">AI assistant</p>
              <p className="text-[11px] text-zinc-400">Gemini 2.0 Flash · SSE streaming</p>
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

          {/* Chat */}
          <AIChat mode={mode} courseId={courseId} lessonId={lessonId} />
        </div>
      )}
    </>
  )
}