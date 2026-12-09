import React from 'react'
import { Bell, Menu, X } from 'lucide-react'

export default function Navbar({ sidebarOpen, onToggleSidebar }) {
  return (
    <header className="flex h-14 flex-shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-800 sm:gap-3 sm:px-5" role="banner">
      <button
        className="btn btn-ghost btn-icon md:hidden"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={sidebarOpen}
        aria-controls="main-navigation"
      >
        {sidebarOpen ? <X size={17} /> : <Menu size={17} />}
      </button>
      <div className="flex-1" />
      <button className="btn btn-ghost btn-icon relative" aria-label="Notifications">
        <Bell size={15} />
        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-brand-600 ring-2 ring-white dark:ring-zinc-900" aria-hidden="true" />
      </button>
    </header>
  )
}