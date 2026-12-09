import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap, Menu, X, Moon, Sun } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

const NAV_LINKS = [
  { href: '#how',          label: 'How it works' },
  { href: '#features',     label: 'Features'     },
  { href: '#testimonials', label: 'Stories'      },
  { href: '#pricing',      label: 'Pricing'      },
]

export default function LandingNav() {
  const [scrolled,   setScrolled]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { dark, toggleDark }        = useAuthStore()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* sync <html> class so Tailwind dark: utilities work on the landing page too */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <nav
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#151823]/90 dark:bg-[#151823]/95 backdrop-blur-xl border-b border-white/[0.07]'
          : 'bg-transparent border-b border-transparent'
      }`}
      aria-label="Main navigation"
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-6">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 font-semibold text-white tracking-tight flex-shrink-0"
          aria-label="busy-learner home"
        >
          <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
            <GraduationCap size={16} className="text-white" aria-hidden="true" />
          </div>
          busy-learner
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-1 ml-auto" role="list">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              role="listitem"
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all"
            >
              {label}
            </a>
          ))}
        </div>

        {/* Right cluster */}
        <div className="hidden md:flex items-center gap-2 ml-4">
          {/* Theme toggle */}
          <button
            onClick={toggleDark}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white border border-white/10 hover:bg-white/[0.06] hover:border-white/20 transition-all"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <Link
            to="/login"
            className="px-4 py-2 rounded-lg text-sm text-white border border-white/10 hover:bg-white/[0.04] hover:border-white/20 transition-all"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-lg text-sm bg-brand-600 text-white hover:bg-brand-700 transition-all shadow-lg shadow-brand-600/20"
          >
            Get started free
          </Link>
        </div>

        {/* Mobile: theme + hamburger */}
        <div className="md:hidden flex items-center gap-2 ml-auto">
          <button
            onClick={toggleDark}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white border border-white/10 hover:bg-white/[0.06] transition-all"
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white border border-white/10 hover:bg-white/[0.06] transition-all"
            onClick={() => setMobileOpen(o => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-[#13162A] border-t border-white/[0.07] px-6 py-4 flex flex-col gap-2">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="py-2 text-sm text-slate-400 hover:text-white transition-colors"
              onClick={() => setMobileOpen(false)}
            >
              {label}
            </a>
          ))}
          <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-white/[0.07]">
            <Link
              to="/login"
              className="btn justify-center border border-white/10 text-white hover:bg-white/[0.04]"
              onClick={() => setMobileOpen(false)}
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="btn btn-primary justify-center"
              onClick={() => setMobileOpen(false)}
            >
              Get started free
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}