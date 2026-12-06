import React from 'react'
import { Search, Moon, Sun, Bell } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import clsx from 'clsx'

export default function Navbar() {
  const { dark, toggleDark } = useAuth()
  return (
    <header className="h-14 flex-shrink-0 flex items-center gap-3 px-5 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800" role="banner">
      <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 h-8 w-56" role="search">
        <Search size={13} className="text-zinc-400 flex-shrink-0" aria-hidden="true" />
        <input type="search" placeholder="Search…" aria-label="Search courses and lessons" className="bg-transparent border-none outline-none text-sm text-zinc-700 dark:text-zinc-200 placeholder:text-zinc-400 w-full" />
      </div>
      <div className="flex-1" />
      <button onClick={toggleDark} className={clsx('btn btn-ghost btn-icon', dark && 'bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-300')} aria-label={dark ? 'Light mode' : 'Dark mode'}>
        {dark ? <Sun size={15} /> : <Moon size={15} />}
      </button>
      <button className="btn btn-ghost btn-icon relative" aria-label="Notifications">
        <Bell size={15} />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-600 ring-2 ring-white dark:ring-zinc-900" aria-hidden="true" />
      </button>
    </header>
  )
}