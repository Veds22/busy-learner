import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useCreateCourse } from '../../hooks/useCourses'

export default function CourseCreatePage() {
  const nav    = useNavigate()
  const create = useCreateCourse()
  const [form, setForm] = useState({ title: '', category: '', description: '' })
  const F = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function handleSubmit(e) {
    e.preventDefault()
    const { data } = await create.mutateAsync(form)
    nav(`/courses/${data.id}`)
  }

  return (
    <div className="max-w-xl space-y-5">
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}><ArrowLeft size={14} /> Back</button>
      <h1 className="text-xl font-semibold tracking-tight">Create a new course</h1>
      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <div className="alert alert-indigo text-sm">Courses start as <strong>Draft</strong>. Add at least one lesson before publishing.</div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="c-title">Course title</label>
          <input id="c-title" required className="field" placeholder="e.g. Advanced FastAPI" {...F('title')} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="c-category">Category</label>
          <input
            id="c-category"
            required
            maxLength={100}
            className="field"
            placeholder="e.g. Programming, Design, Business"
            {...F('category')}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="c-desc">Description</label>
          <textarea id="c-desc" rows={4} className="field resize-none" placeholder="What will learners achieve?" {...F('description')} />
        </div>
        <button type="submit" className="btn btn-primary justify-center" disabled={create.isPending}>
          {create.isPending ? 'Creating…' : 'Create course'}
        </button>
      </form>
    </div>
  )
}