import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { register } from '../../api/auth'
import { useAuthStore } from '../../store/authStore'

function getRegistrationError(error) {
  const detail = error?.response?.data?.detail
  if (typeof detail === 'string') return detail

  if (Array.isArray(detail)) {
    const fieldLabels = {
      full_name: 'Full name',
      email: 'Email',
      password: 'Password',
      role: 'Account type',
    }
    const messages = detail.flatMap((item) => {
      if (typeof item === 'string') return [item]
      if (!item || typeof item !== 'object' || typeof item.msg !== 'string') return []

      const location = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : ''
      const field = fieldLabels[location]
      return [`${field ? `${field}: ` : ''}${item.msg}`]
    })
    if (messages.length) return messages.join(' ')
  }

  return 'Unable to create account. Please check your details and try again.'
}

export default function RegisterPage() {
  const [form, setForm]    = useState({ full_name: '', email: '', password: '', role: 'learner' })
  const [error, setError]  = useState('')
  const [loading, setLoad] = useState(false)
  const setAuth            = useAuthStore((s) => s.setAuth)
  const nav                = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoad(true)
    try {
      const { data } = await register(form)
      setAuth(data.access_token, data.user)
      nav('/dashboard', { replace: true })
    } catch (err) {
      setError(getRegistrationError(err))
    } finally { setLoad(false) }
  }

  const F = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) })

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-100 via-white to-emerald-100 p-4 dark:from-zinc-950 dark:via-zinc-900 dark:to-brand-950">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center mb-4">
            <GraduationCap size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
        </div>

        <form onSubmit={handleSubmit} className="card flex flex-col gap-4" noValidate>
          {error && <div className="alert alert-red text-sm" role="alert" aria-live="polite">{error}</div>}

          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="name">Full name</label>
            <input id="name" type="text" required className="field" placeholder="Jane Doe" {...F('full_name')} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" required className="field" placeholder="you@example.com" {...F('email')} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="reg-pass">Password</label>
            <input id="reg-pass" type="password" required minLength={8} className="field" placeholder="Min. 8 characters" {...F('password')} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="role">I am a…</label>
            <select id="role" className="field" {...F('role')}>
              <option value="learner">Learner</option>
              <option value="instructor">Instructor</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary w-full justify-center mt-1" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-center text-zinc-400 mt-5">
          Have an account?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}