import React from 'react'
import clsx from 'clsx'

export default function StatCard({ label, value, delta, deltaUp, icon: Icon, accent = 'indigo' }) {
  const accents = {
    indigo:  'bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-300',
    emerald: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-300',
    amber:   'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-300',
    zinc:    'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400',
  }
  return (
    <div className="card-sm flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400 uppercase tracking-wide">{label}</span>
        {Icon && (
          <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', accents[accent])}>
            <Icon size={15} aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="text-3xl font-semibold tracking-tight leading-none">{value}</p>
      {delta && (
        <p className={clsx('text-xs flex items-center gap-1', deltaUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400')}>
          {deltaUp ? '↑' : '—'} {delta}
        </p>
      )}
    </div>
  )
}