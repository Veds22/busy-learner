import React from 'react'
import { pct } from '../../utils/formatDate'

export default function EnrollmentBreakdown({ courses = [] }) {
  return (
    <div className="flex flex-col gap-4">
      {courses.map((c) => {
        const p = pct(c.completions, c.enrolled)
        return (
          <div key={c.id}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium truncate">{c.title}</span>
              <span className="text-zinc-400 ml-2 flex-shrink-0">{c.completions}/{c.enrolled}</span>
            </div>
            <div className="prog-track">
              <div className="prog-fill" style={{ width: `${p}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}