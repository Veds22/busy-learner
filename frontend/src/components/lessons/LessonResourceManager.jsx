import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink, FileText, Link2, Trash2, Upload } from 'lucide-react'
import {
  createLessonResourceLink,
  deleteLessonResource,
  getLessonResources,
  uploadLessonResource,
} from '../../api/lessons'

function formatFileSize(size) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export default function LessonResourceManager({ courseId, lessonId, canManage }) {
  const queryClient = useQueryClient()
  const [showLinkForm, setShowLinkForm] = useState(false)
  const [linkForm, setLinkForm] = useState({ title: '', url: '' })
  const hasSavedLesson = !!lessonId && lessonId !== 'new'
  const resourceQuery = useQuery({
    queryKey: ['lesson-resources', courseId, lessonId],
    queryFn: () => getLessonResources(courseId, lessonId).then((response) => response.data),
    enabled: canManage && hasSavedLesson,
  })

  const invalidateResources = () =>
    queryClient.invalidateQueries({ queryKey: ['lesson-resources', courseId, lessonId] })
  const upload = useMutation({
    mutationFn: (file) => uploadLessonResource(courseId, lessonId, file),
    onSuccess: invalidateResources,
  })
  const createLink = useMutation({
    mutationFn: (data) => createLessonResourceLink(courseId, lessonId, data),
    onSuccess: async () => {
      await invalidateResources()
      setLinkForm({ title: '', url: '' })
      setShowLinkForm(false)
    },
  })
  const remove = useMutation({
    mutationFn: (resourceId) => deleteLessonResource(courseId, lessonId, resourceId),
    onSuccess: invalidateResources,
  })

  const error =
    upload.error?.response?.data?.detail ??
    createLink.error?.response?.data?.detail ??
    remove.error?.response?.data?.detail ??
    (resourceQuery.isError ? 'Could not load lesson resources.' : null) ??
    (upload.isError ? 'Could not upload resource.' : null) ??
    (createLink.isError ? 'Could not add resource link.' : null) ??
    (remove.isError ? 'Could not remove resource.' : null)

  if (!canManage) return null

  return (
    <aside className="card space-y-4" aria-label="Lesson resources">
      <div>
        <h2 className="text-base font-semibold">Resources</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Add files or links for learners. Files up to 20 MB.
        </p>
      </div>

      {!hasSavedLesson ? (
        <p className="text-sm text-zinc-500">Save the lesson first to attach resources.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <label className={`btn btn-secondary btn-sm cursor-pointer ${upload.isPending ? 'pointer-events-none opacity-60' : ''}`}>
              <Upload size={13} /> {upload.isPending ? 'Uploading…' : 'Upload file'}
              <input
                type="file"
                className="sr-only"
                accept=".csv,.doc,.docx,.gif,.jpeg,.jpg,.md,.pdf,.png,.ppt,.pptx,.txt,.webp,.xls,.xlsx,.zip"
                disabled={upload.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) upload.mutate(file)
                  event.target.value = ''
                }}
              />
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowLinkForm((visible) => !visible)}
            >
              <Link2 size={13} /> Add link
            </button>
          </div>

          {showLinkForm && (
            <form
              className="space-y-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700"
              onSubmit={(event) => {
                event.preventDefault()
                createLink.mutate(linkForm)
              }}
            >
              <label className="grid gap-1 text-sm">
                Title
                <input
                  className="field"
                  required
                  maxLength={255}
                  value={linkForm.title}
                  onChange={(event) => setLinkForm({ ...linkForm, title: event.target.value })}
                  placeholder="Video or reading title"
                />
              </label>
              <label className="grid gap-1 text-sm">
                URL
                <input
                  className="field"
                  type="url"
                  required
                  value={linkForm.url}
                  onChange={(event) => setLinkForm({ ...linkForm, url: event.target.value })}
                  placeholder="https://..."
                />
              </label>
              <button className="btn btn-primary btn-sm" disabled={createLink.isPending}>
                {createLink.isPending ? 'Adding…' : 'Save link'}
              </button>
            </form>
          )}

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          {resourceQuery.isLoading ? (
            <p className="text-sm text-zinc-400">Loading resources…</p>
          ) : resourceQuery.data?.length ? (
            <ul className="space-y-2">
              {resourceQuery.data.map((resource) => (
                <li key={resource.id} className="flex items-center gap-2 rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
                  {resource.kind === 'link'
                    ? <ExternalLink size={15} className="shrink-0 text-brand-600" />
                    : <FileText size={15} className="shrink-0 text-brand-600" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{resource.title}</p>
                    <p className="text-xs text-zinc-400">
                      {resource.kind === 'file' ? formatFileSize(resource.size_bytes) : 'Web link'}
                    </p>
                  </div>
                  {resource.kind === 'link' && (
                    <a
                      className="btn btn-ghost btn-sm"
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${resource.title}`}
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-red-600"
                    disabled={remove.isPending && remove.variables === resource.id}
                    aria-label={`Remove ${resource.title}`}
                    onClick={() => remove.mutate(resource.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-400">No resources added yet.</p>
          )}
        </>
      )}
    </aside>
  )
}
