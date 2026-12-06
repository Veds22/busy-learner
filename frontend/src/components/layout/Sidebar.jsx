import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Compass, BookOpen, PlayCircle, MessageSquare,
  BarChart2, ClockArrowUp, GraduationCap,
  TriangleAlert, LogOut, UsersRound,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import clsx from 'clsx'

const learnerLinks = [
  { to: '/dashboard',  Icon: LayoutDashboard,  label: 'Dashboard' },
  { to: '/courses',    Icon: Compass,           label: 'Discover' },
  { to: '/my-courses', Icon: BookOpen,          label: 'My courses' },
  { to: '/discussions',Icon: MessageSquare,     label: 'Discussions', badge: 3 },
  { to: '/alerts',     Icon: TriangleAlert,     label: 'Alerts' },
]
const instructorLinks = [
  { to: '/enroll/bulk',Icon: UsersRound,        label: 'Bulk enroll' },
  { to: '/stats',      Icon: BarChart2,         label: 'Stats' },
  { to: '/activity-log',Icon: ClockArrowUp,     label: 'Activity log' },
]

function Item({ to, Icon, label, badge }) {
  return (
    <NavLink to={to} className={({ isActive }) => clsx('nav-item', isActive && 'active')}>
      <Icon size={16} aria-hidden="true" />
      <span className="flex-1 truncate">{label}</span>
      {badge && (
        <span className="ml-auto bg-brand-600 text-white text-[10px] px-1.5 py-px rounded-full" aria-label={`${badge} unread`}>
          {badge}
        </span>
      )}
    </NavLink>
  )
}

export default function Sidebar() {
  const { user, isInstructor, logout } = useAuth()
  const initials = (user?.name ?? 'U').split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()

  return (
    <nav className="w-60 flex-shrink-0 flex flex-col bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 overflow-hidden z-10" aria-label="Main navigation">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 py-[14px] border-b border-zinc-200 dark:border-zinc-800">
        <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
          <GraduationCap size={16} className="text-white" aria-hidden="true" />
        </div>
        <span className="text-[15px] font-semibold tracking-tight">busy-learner</span>
      </div>

      {/* Links */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4">
        <section>
          <p className="text-[11px] font-medium text-zinc-400 px-2 py-1.5 uppercase tracking-wide">Overview</p>
          {learnerLinks.map(l => <Item key={l.to} {...l} />)}
        </section>
        {isInstructor && (
          <section>
            <p className="text-[11px] font-medium text-zinc-400 px-2 py-1.5 uppercase tracking-wide">Instructor</p>
            {instructorLinks.map(l => <Item key={l.to} {...l} />)}
          </section>
        )}
      </div>

      {/* User */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all group cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xs font-semibold flex-shrink-0" aria-hidden="true">{initials}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name ?? 'User'}</p>
            <p className="text-[11px] text-zinc-400 capitalize">{user?.role ?? 'learner'}</p>
          </div>
          <button onClick={logout} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all" aria-label="Log out">
            <LogOut size={13} className="text-zinc-500" />
          </button>
        </div>
      </div>
    </nav>
  )
}