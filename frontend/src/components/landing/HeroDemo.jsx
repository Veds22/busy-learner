import React, { useEffect, useState } from 'react'

const CODE_LINES = [
  { html: '',                                                                       delay: 0    },
  { html: '<span class="text-indigo-400">def</span> <span class="text-emerald-400">add</span>(a, b):',  delay: 400  },
  { html: '  <span class="text-indigo-400">return</span> a + b',                   delay: 900  },
  { html: '',                                                                       delay: 1300 },
  { html: 'result = add(<span class="text-amber-300">10</span>, <span class="text-amber-300">25</span>)', delay: 1500 },
  { html: '<span class="text-indigo-400">print</span>(<span class="text-amber-300">f"Sum: {result}"</span>)', delay: 2100 },
  { html: '<span class="text-slate-500"># → Sum: 35</span>',                       delay: 2700 },
]

const LESSONS = [
  { label: '1. Introduction to Python',   state: 'done'   },
  { label: '2. Variables & Data Types',   state: 'done'   },
  { label: '3. Functions & Scope',        state: 'active', id: 'active-row' },
  { label: '4. Loops & Iteration',        state: 'locked' },
  { label: '5. Classes & Objects',        state: 'locked' },
]

export default function HeroDemo() {
  const [rendered,  setRendered]  = useState([])
  const [progWidth, setProgWidth] = useState('30%')
  const [progLabel, setProgLabel] = useState('3/10')
  const [lesson3Done, setLesson3Done] = useState(false)

  useEffect(() => {
    const timers = CODE_LINES.map(({ html, delay }) =>
      setTimeout(() => setRendered(prev => [...prev, html]), delay)
    )
    const t1 = setTimeout(() => { setProgWidth('40%'); setProgLabel('4/10'); setLesson3Done(true) }, 3800)
    return () => { timers.forEach(clearTimeout); clearTimeout(t1) }
  }, [])

  return (
    <div
      className="bg-[#13162A] border border-white/[0.07] rounded-2xl overflow-hidden shadow-2xl shadow-black/60"
      style={{ animation: 'float 6s 1.5s ease-in-out infinite' }}
      aria-label="Lesson player demo"
      aria-hidden="true"
    >
      {/* Window chrome */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="w-2.5 h-2.5 rounded-full bg-red-500"   />
        <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        <span className="ml-3 text-xs text-slate-500 flex-1 text-center">busy-learner · Intro to Python</span>
      </div>

      <div className="p-5">
        {/* Lesson header */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-white">Lesson 3: Functions</span>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-brand-600/20 text-brand-300 border border-brand-600/30">In progress</span>
        </div>

        {/* Video / code pane */}
        <div className="bg-[#0A0B14] rounded-xl aspect-video flex items-center justify-center mb-3 border border-white/[0.04] overflow-hidden">
          <div className="font-mono text-xs leading-7 text-slate-400 text-left px-5 py-3 w-full">
            {rendered.map((line, i) => (
              <div key={i} dangerouslySetInnerHTML={{ __html: line || '&nbsp;' }} />
            ))}
            {rendered.length < CODE_LINES.length && (
              <span className="inline-block w-2 h-3.5 bg-brand-400 rounded-sm align-middle ml-0.5 animate-pulse" />
            )}
          </div>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-3 mb-3">
          <span className="text-[11px] text-slate-500 whitespace-nowrap">Progress</span>
          <div className="flex-1 h-1 bg-white/[0.07] rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-emerald-500 transition-all duration-[1200ms]"
              style={{ width: progWidth }}
            />
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">{progLabel}</span>
        </div>

        {/* Lesson list */}
        <div className="flex flex-col gap-1.5">
          {LESSONS.map(({ label, state, id }, i) => {
            const isDone   = state === 'done' || (state === 'active' && lesson3Done)
            const isActive = state === 'active' && !lesson3Done
            const isLocked = state === 'locked'
            return (
              <div
                key={i}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs border transition-all duration-500 ${
                  isDone   ? 'border-emerald-500/20 bg-emerald-500/[0.04] text-slate-400' :
                  isActive ? 'border-brand-500/35 bg-brand-600/10 text-white' :
                             'border-transparent text-slate-600'
                }`}
              >
                <div className={`w-4.5 h-4.5 w-[18px] h-[18px] rounded-full border flex items-center justify-center text-[9px] font-semibold flex-shrink-0 transition-all duration-500 ${
                  isDone   ? 'bg-emerald-500 border-emerald-500 text-white' :
                  isActive ? 'border-brand-400 text-brand-400' :
                             'border-slate-700 text-slate-700'
                }`}>
                  {isDone ? '✓' : isActive ? '▶' : '—'}
                </div>
                <span>{label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}