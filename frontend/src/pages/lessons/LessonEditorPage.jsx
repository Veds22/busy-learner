import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { createLesson, updateLesson } from '../../api/lessons'

export default function LessonEditorPage() {
  const { courseId, lessonId } = useParams()
  const nav  = useNavigate()
  const isNew = lessonId === 'new'
  const [form, setForm] = useState({ title: '', content: '', video_url: '', position: 1 })
  const [saving, setSaving] = useState(false)

  const F = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      if (isNew) await createLesson(courseId, form)
      else await updateLesson(courseId, lessonId, form)
      nav(`/courses/${courseId}`)
    } finally { setSaving(false) }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <button className="btn btn-ghost btn-sm" onClick={() => nav(-1)}><ArrowLeft size={14} /> Back</button>
      <h1 className="text-xl font-semibold">{isNew ? 'Add lesson' : 'Edit lesson'}</h1>
      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="l-title">Lesson title</label>
          <input id="l-title" required className="field" placeholder="e.g. Introduction to Functions" {...F('title')} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="l-video">Video URL</label>
          <input id="l-video" type="url" className="field" placeholder="https://…" {...F('video_url')} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="l-content">Lesson notes (Markdown)</label>
          <textarea id="l-content" rows={8} className="field resize-y font-mono text-xs" placeholder="## Lesson content…" {...F('content')} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="l-pos">Position</label>
          <input id="l-pos" type="number" min={1} className="field w-24" {...F('position')} />
        </div>
        <button type="submit" className="btn btn-primary justify-center" disabled={saving}>
          {saving ? 'Saving…' : isNew ? 'Create lesson' : 'Save changes'}
        </button>
      </form>
    </div>
  )
}