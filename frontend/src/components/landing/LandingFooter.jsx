import React from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'

const COLS = [
  { heading: 'Product', links: [{ label: 'Features', href: '#features' }, { label: 'Pricing', href: '#pricing' }, { label: 'How it works', href: '#how' }, { label: 'Get started', href: '/register' }] },
  { heading: 'Learn',   links: [{ label: 'Browse courses', href: '/courses' }, { label: 'My courses', href: '/my-courses' }, { label: 'Discussions', href: '/discussions' }, { label: 'Dashboard', href: '/dashboard' }] },
  { heading: 'Company', links: [{ label: 'About', href: '#' }, { label: 'Blog', href: '#' }, { label: 'Privacy', href: '#' }, { label: 'Terms', href: '#' }] },
]

export default function LandingFooter() {
  return (
    <footer className="bg-slate-50 dark:bg-[#13162A] border-t border-slate-200 dark:border-white/[0.06] transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-6 pt-16 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900 dark:text-white tracking-tight mb-4">
              <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
                <GraduationCap size={16} className="text-white" />
              </div>
              busy-learner
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed max-w-[240px]">
              A focused LMS for people who actually want to finish what they start.
            </p>
          </div>
          {COLS.map(col => (
            <div key={col.heading}>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-4">{col.heading}</h4>
              <ul className="flex flex-col gap-2.5">
                {col.links.map(({ label, href }) => (
                  <li key={label}>
                    {href.startsWith('/') ? (
                      <Link to={href} className="text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">{label}</Link>
                    ) : (
                      <a href={href} className="text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors">{label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-slate-200 dark:border-white/[0.06]">
          <span className="text-xs text-slate-400">© 2026 busy-learner. Built for Assignment 05.</span>
          <div className="flex gap-3" aria-label="Social links">
            {['GH', '𝕏', 'in'].map(s => (
              <a key={s} href="#" className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/[0.08] flex items-center justify-center text-xs text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20 transition-all" aria-label={s}>{s}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}