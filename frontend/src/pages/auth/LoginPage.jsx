import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { GraduationCap, Eye, EyeOff } from 'lucide-react'
import { login } from '../../api/auth'
import { useAuthStore } from '../../store/authStore'

const DEMO_ACCOUNTS = {
  instructor: { email: 'alice@example.com', password: 'password123' },
  learner: { email: 'learner1@example.com', password: 'password123' },
}

export default function LoginPage() {
  const [form, setForm]     = useState({ email: '', password: '' })
  const [show, setShow]     = useState(false)
  const [error, setError]   = useState('')
  const [loading, setLoad]  = useState(false)
  const setAuth             = useAuthStore((s) => s.setAuth)
  const nav                 = useNavigate()

  function fillDemoAccount(role) {
    setForm(DEMO_ACCOUNTS[role])
    setShow(false)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoad(true)
    try {
      const { data } = await login(form)
      setAuth(data.access_token, data.user)
      nav('/dashboard', { replace: true })
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to sign in. Check your email and password and try again.',
      )
    } finally {
      setLoad(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-100 via-white to-emerald-100 p-4 dark:from-zinc-950 dark:via-zinc-900 dark:to-brand-950">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center mb-4">
            <GraduationCap size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-sm text-zinc-400 mt-1">Sign in to busy-learner</p>
        </div>

        <form onSubmit={handleSubmit} className="card flex flex-col gap-4" noValidate>
          {error && <div className="alert alert-red text-sm" role="alert" aria-live="polite">{error}</div>}

          <div className="space-y-2">
            <p className="text-sm font-medium">Try a demo account</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn btn-secondary w-full justify-center"
                onClick={() => fillDemoAccount('instructor')}
                disabled={loading}
              >
                Instructor demo
              </button>
              <button
                type="button"
                className="btn btn-secondary w-full justify-center"
                onClick={() => fillDemoAccount('learner')}
                disabled={loading}
              >
                Learner demo
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="email">Email</label>
            <input
              id="email" type="email" required autoComplete="email"
              className="field" placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="password">Password</label>
            <div className="relative">
              <input
                id="password" type={show ? 'text' : 'password'} required autoComplete="current-password"
                className="field pr-10" placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full justify-center mt-1" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-sm text-center text-zinc-400 mt-5">
          No account?{' '}
          <Link to="/register" className="text-brand-600 font-medium hover:underline">Register</Link>
        </p>
      </div>
    </div>
  )
}