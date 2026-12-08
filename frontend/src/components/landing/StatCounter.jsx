import React from 'react'
import { useCounter } from '../../hooks/useScrollReveal'

export default function StatCounter({ value, suffix, label, sublabel }) {
  const ref = useCounter(value)
  return (
    <div className="bg-white dark:bg-[#13162A] px-8 py-10 text-center transition-colors duration-300">
      <div className="text-4xl font-semibold tracking-tight text-slate-900 dark:text-white leading-none">
        <span ref={ref}>0</span>
        <span className="text-brand-600 dark:text-brand-400">{suffix}</span>
      </div>
      <div className="text-sm text-slate-500 dark:text-slate-400 mt-2">{label}</div>
      {sublabel && <div className="text-xs text-slate-400 dark:text-slate-600 mt-1">{sublabel}</div>}
    </div>
  )
}