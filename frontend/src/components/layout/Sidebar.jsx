import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Compass, BookOpen, MessageSquare,
  BarChart2, GraduationCap, PanelLeftClose, PanelLeftOpen,
  TriangleAlert, LogOut, UsersRound, X, Moon, Sun,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { logout as logoutRequest } from '../../api/auth'
import clsx from 'clsx'

const learnerLinks = [
  { to: '/dashboard',  Icon: LayoutDashboard,  label: 'Dashboard' },
  { to: '/courses',    Icon: Compass,           label: 'Discover' },
  { to: '/my-courses', Icon: BookOpen,          label: 'My courses' },
  { to: '/discussions',Icon: MessageSquare,     label: 'Discussions', badge: 3 },
  { to: '/alerts',     Icon: TriangleAlert,     label: 'Alerts' },
]
const instructorLinks = [
  { to: '/my-courses', Icon: BookOpen,          label: 'My courses' },
  { to: '/enroll/bulk',Icon: UsersRound,        label: 'Bulk enroll' },
  { to: '/stats',      Icon: BarChart2,         label: 'Stats' },
]

function Item({ to, Icon, label, badge, collapsed, onNavigate }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      className={({ isActive }) => clsx(
        'nav-item relative',
        isActive && 'active',
        collapsed && 'md:justify-center md:px-0',
      )}
    >
      <Icon size={16} aria-hidden="true" />
      <span className={clsx('flex-1 truncate', collapsed && 'md:sr-only')}>{label}</span>
      {badge && (
        <span
          className={clsx(
            'ml-auto bg-brand-600 text-white text-[10px] px-1.5 py-px rounded-full',
            collapsed && 'md:absolute md:right-1 md:top-1 md:ml-0 md:px-1 md:text-[8px]',
          )}
          aria-label={`${badge} unread`}
        >
          {badge}
        </span>
      )}
    </NavLink>
  )
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
}) {
  const { user, isInstructor, logout, dark, toggleDark } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const fullName = user?.full_name ?? user?.name ?? 'User'
  const initials = fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const navigationProps = { collapsed, onNavigate: onCloseMobile }

  async function handleLogout() {
    setLogoutError('')
    setLoggingOut(true)
    try {
      await logoutRequest()
      logout()
    } catch (error) {
      setLogoutError(error.response?.data?.detail ?? 'Could not end your session. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <nav
      id="main-navigation"
      className={clsx(
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-shrink-0 flex-col overflow-hidden border-r border-zinc-200 bg-white transition-[width,transform] duration-200 dark:border-zinc-700 dark:bg-zinc-800 md:static md:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        collapsed ? 'md:w-[76px]' : 'md:w-60',
      )}
      aria-label="Main navigation"
    >
      {/* Brand */}
      <div className={clsx(
        'flex flex-shrink-0 items-center gap-2.5 border-b border-zinc-200 px-4 py-[14px] dark:border-zinc-700',
        collapsed && 'md:gap-1 md:px-2',
      )}>
        <div className={clsx(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-600',
          collapsed && 'md:h-7 md:w-7',
        )}>
          <GraduationCap size={16} className="text-white" aria-hidden="true" />
        </div>
        <span className={clsx('text-[15px] font-semibold tracking-tight', collapsed && 'md:hidden')}>busy-learner</span>
        <button
          className={clsx(
            'btn btn-ghost btn-icon ml-auto hidden md:inline-flex',
            collapsed && 'md:h-7 md:w-7',
          )}
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
        <button
          className="btn btn-ghost btn-icon ml-auto md:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
        >
          <X size={17} />
        </button>
      </div>

      {/* Links */}
      <div className="flex-1 space-y-4 overflow-y-auto p-2">
        <section>
          <p className={clsx('px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-400', collapsed && 'md:sr-only')}>Overview</p>
          {learnerLinks.map((link) => <Item key={link.to} {...link} {...navigationProps} />)}
        </section>
        {isInstructor && (
          <section>
            <p className={clsx('px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-400', collapsed && 'md:sr-only')}>Instructor</p>
            {instructorLinks.map((link) => <Item key={link.to} {...link} {...navigationProps} />)}
          </section>
        )}
      </div>

      {/* User */}
      <div className="flex-shrink-0 border-t border-zinc-200 p-3 dark:border-zinc-700">
        {logoutError && <p className="mb-2 text-xs text-red-600 dark:text-red-400" role="alert">{logoutError}</p>}
        <div className={clsx(
          'group flex items-center gap-2.5 rounded-lg px-2 py-2 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700',
          collapsed && 'md:flex-col md:px-0',
        )}>
          <div
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"
            aria-hidden="true"
            title={collapsed ? fullName : undefined}
          >
            {initials}
          </div>
          <div className={clsx('min-w-0 flex-1', collapsed && 'md:hidden')}>
            <p className="truncate text-sm font-medium">{fullName}</p>
            <p className="text-[11px] capitalize text-zinc-400">{user?.role ?? 'learner'}</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={clsx('rounded p-1 transition-all hover:bg-zinc-200 disabled:opacity-50 dark:hover:bg-zinc-700', collapsed && 'md:mt-1')}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={14} className="text-zinc-500" />
          </button>
        </div>
        <button
          onClick={toggleDark}
          className={clsx(
            'mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-700',
            collapsed && 'md:justify-center md:px-0',
          )}
          aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          <span className={clsx(collapsed && 'md:sr-only')}>Theme</span>
        </button>
      </div>
    </nav>
  )
}