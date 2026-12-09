import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CircleCheck, Bookmark, Download, ExternalLink, FileText, Pencil, Trash2, Upload, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import {
  createLessonResourceLink,
  deleteLessonResource,
  downloadLessonResource,
  getLesson,
  getLessonBookmark,
  getLessonResources,
  getLessons,
  lessonResourceViewUrl,
  removeLessonBookmark,
  saveLessonBookmark,
  uploadLessonResource,
} from '../../api/lessons'
import { completeLesson, getProgress } from '../../api/progress'
import { myEnrolled } from '../../api/enrollments'
import { getThreads, getThread, createThread, createPost } from '../../api/discussions'
import { useAuth } from '../../hooks/useAuth'
import { getCourse } from '../../api/courses'
import LessonList from '../../components/lessons/LessonList'
import ThreadList from '../../components/discussions/ThreadList'
import PostComposer from '../../components/discussions/PostComposer'

function formatFileSize(size) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function getYouTubeEmbedUrl(value) {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    let videoId

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0]
    } else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      videoId = url.searchParams.get('v')
        ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]
    }

    return videoId && /^[\w-]{11}$/.test(videoId)
      ? `https://www.youtube-nocookie.com/embed/${videoId}`
      : null
  } catch {
    return null
  }
}

function isPdfUrl(value) {
  try {
    return new URL(value).pathname.toLowerCase().endsWith('.pdf')
  } catch {
    return false
  }
}

function ContentSection({
  courseId,
  lesson,
  threads,
  resources,
  resourcesLoading,
  isInstructor,
  canDiscuss,
  discussionAccessMessage,
  bookmarkSaved,
  bookmarkLoading,
  bookmarkUnavailable,
  bookmarkPending,
  bookmarkError,
  onToggleBookmark,
  onRetryBookmark,
  uploadingResource,
  deletingResourceId,
  onCreatePost,
  onUploadResource,
  onDeleteResource,
  onDownloadResource,
  resourceError,
  resourceCount,
}) {
  const [tab, setTab] = useState('notes')
  const [selectedPreviewId, setSelectedPreviewId] = useState(null)
  const [activeVideo, setActiveVideo] = useState(null)
  const [showLinkForm, setShowLinkForm] = useState(false)
  const [linkForm, setLinkForm] = useState({ title: '', url: '' })
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!activeVideo) return undefined

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setActiveVideo(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [activeVideo])

  const createLink = useMutation({
    mutationFn: (data) => createLessonResourceLink(courseId, lesson.id, data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['lesson-resources', courseId, lesson.id] })
      setLinkForm({ title: '', url: '' })
      setShowLinkForm(false)
    },
  })

  const TABS = [
    { id: 'notes',      label: 'Notes' },
    { id: 'resources',  label: 'Resources', count: resourceCount },
    { id: 'discussion', label: 'Discussion', count: threads?.length },
  ]

  return (
    <section className="content-surface" aria-label="Lesson content">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-700">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{lesson?.title ?? 'Lesson'}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {lesson?.created_at && 'Published recently'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={`btn btn-sm ${bookmarkSaved ? 'btn-primary' : 'btn-secondary'}`}
            onClick={onToggleBookmark}
            disabled={bookmarkLoading || bookmarkUnavailable || bookmarkPending}
            aria-pressed={bookmarkSaved}
          >
            <Bookmark size={13} fill={bookmarkSaved ? 'currentColor' : 'none'} />
            {bookmarkLoading ? 'Checking…' : bookmarkPending ? 'Saving…' : bookmarkSaved ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>
      {bookmarkError && (
        <p className="px-5 pt-3 text-sm text-red-600 dark:text-red-400" role="alert">
          {bookmarkError}
          {onRetryBookmark && (
            <button className="ml-2 underline" onClick={onRetryBookmark}>Retry</button>
          )}
        </p>
      )}

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-700 px-2">
        {TABS.map(({ id, label, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex flex-shrink-0 items-center gap-1.5 px-4 py-3 text-sm font-medium transition-all border-b-2 ${
              tab === id
                ? 'border-brand-600 text-brand-700 dark:text-brand-300'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            {label}
            {count > 0 && <span className="tag tag-indigo text-[10px] py-0 px-1.5">{count}</span>}
          </button>
        ))}
      </div>

      {/* Panel body */}
      <div className="p-5 overflow-y-auto max-h-72">
        {tab === 'notes' && (
          lesson?.content?.trim() ? (
            <article className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              <ReactMarkdown components={{
                p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                h1: ({ children }) => <h1 className="mb-3 text-xl font-semibold">{children}</h1>,
                h2: ({ children }) => <h2 className="mb-2 mt-4 text-lg font-semibold">{children}</h2>,
                h3: ({ children }) => <h3 className="mb-2 mt-3 text-base font-semibold">{children}</h3>,
                ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-6">{children}</ul>,
                ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-6">{children}</ol>,
                li: ({ children }) => <li>{children}</li>,
                pre: ({ children }) => <pre className="mb-3 overflow-x-auto rounded-lg bg-zinc-100 p-3 text-xs dark:bg-zinc-800">{children}</pre>,
                code: ({ children, className }) => (
                  <code className={className ?? 'rounded bg-zinc-100 px-1 dark:bg-zinc-800'}>{children}</code>
                ),
                blockquote: ({ children }) => <blockquote className="mb-3 border-l-2 border-brand-500 pl-3 italic">{children}</blockquote>,
                a: ({ children, href }) => <a className="text-brand-600 underline dark:text-brand-300" href={href} target="_blank" rel="noreferrer">{children}</a>,
              }}>
                {lesson.content}
              </ReactMarkdown>
            </article>
          ) : (
            <p className="text-sm text-zinc-400">No lesson notes have been added.</p>
          )
        )}
        {tab === 'resources' && (
          <div className="space-y-3">
            {isInstructor && (
              <div className="flex flex-wrap items-center gap-2">
                <label className={`btn btn-secondary btn-sm w-fit ${uploadingResource ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
                  <Upload size={13} /> {uploadingResource ? 'Uploading…' : 'Upload file'}
                  <input
                    type="file"
                    className="sr-only"
                    accept=".csv,.doc,.docx,.gif,.jpeg,.jpg,.md,.pdf,.png,.ppt,.pptx,.txt,.webp,.xls,.xlsx,.zip"
                    disabled={uploadingResource}
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) onUploadResource(file)
                      event.target.value = ''
                    }}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowLinkForm((visible) => !visible)}
                >
                  Add link
                </button>
              </div>
            )}
            {isInstructor && (
              <p className="text-xs text-zinc-400">PDF, Office, text, CSV, ZIP, and image files up to 20 MB; YouTube and other web links are also supported.</p>
            )}
            {showLinkForm && isInstructor && (
              <form
                className="grid gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700"
                onSubmit={(event) => {
                  event.preventDefault()
                  createLink.mutate(linkForm)
                }}
              >
                <label className="grid gap-1 text-sm">
                  Resource title
                  <input
                    className="field"
                    required
                    maxLength={255}
                    value={linkForm.title}
                    onChange={(event) => setLinkForm({ ...linkForm, title: event.target.value })}
                    placeholder="e.g. Video: Introduction"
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
                <button className="btn btn-primary btn-sm w-fit" disabled={createLink.isPending}>
                  {createLink.isPending ? 'Adding…' : 'Save link'}
                </button>
              </form>
            )}
            {(resourceError || createLink.error) && (
              <p className="text-sm text-red-600" role="alert">
                {createLink.error?.response?.data?.detail
                  ?? resourceError
                  ?? 'Could not add resource link.'}
              </p>
            )}
            {resourcesLoading ? (
              <p className="text-sm text-zinc-400">Loading resources…</p>
            ) : resources.length ? (
              resources.map((resource) => {
                const youtubeUrl = resource.kind === 'link' ? getYouTubeEmbedUrl(resource.url) : null
                const pdfUrl = resource.kind === 'file' && resource.content_type === 'application/pdf'
                  ? lessonResourceViewUrl(courseId, lesson.id, resource.id)
                  : resource.kind === 'link' && isPdfUrl(resource.url)
                    ? resource.url
                    : null
                const isPdfSelected = !!pdfUrl && selectedPreviewId === resource.id

                return (
                  <div key={resource.id} className="space-y-3">
                    <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-700 dark:bg-zinc-800">
                      {resource.kind === 'link'
                        ? <ExternalLink size={18} className="shrink-0 text-brand-600 dark:text-brand-300" />
                        : <FileText size={18} className="shrink-0 text-brand-600 dark:text-brand-300" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{resource.title}</p>
                        <p className="text-xs text-zinc-400">
                          {resource.kind === 'file' ? formatFileSize(resource.size_bytes) : 'Web link'}
                        </p>
                      </div>
                      {youtubeUrl && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setActiveVideo({ title: resource.title, url: youtubeUrl })}
                        >
                          Play video
                        </button>
                      )}
                      {pdfUrl && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedPreviewId(isPdfSelected ? null : resource.id)}
                        >
                          {isPdfSelected ? 'Hide preview' : 'Preview PDF'}
                        </button>
                      )}
                      {resource.kind === 'link' && !youtubeUrl && (
                        <a className="btn btn-secondary btn-sm" href={resource.url} target="_blank" rel="noreferrer">
                          <ExternalLink size={12} /> Open
                        </a>
                      )}
                      {resource.kind === 'file' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => onDownloadResource(resource)}>
                          <Download size={12} /> Download
                        </button>
                      )}
                      {isInstructor && (
                        <button
                          className="btn btn-ghost btn-sm text-red-600"
                          disabled={deletingResourceId === resource.id}
                          aria-label={`Remove ${resource.title}`}
                          onClick={() => onDeleteResource(resource.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                    {isPdfSelected && pdfUrl && (
                      <iframe
                        className="h-[70vh] min-h-96 w-full rounded-lg border border-zinc-200 dark:border-zinc-700"
                        src={pdfUrl}
                        title={resource.title}
                      />
                    )}
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-zinc-400">No resources have been added.</p>
            )}
          </div>
        )}
        {tab === 'discussion' && (
          canDiscuss ? (
            <div className="space-y-5">
              <ThreadList threads={threads ?? []} canModerate={isInstructor} />
              <PostComposer placeholder="Start a discussion…" onSubmit={onCreatePost} />
            </div>
          ) : (
            <p className="text-sm text-zinc-500" role="status">{discussionAccessMessage}</p>
          )
        )}
      </div>
      {activeVideo && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full max-w-5xl overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lesson-video-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <h2 id="lesson-video-title" className="truncate text-sm font-medium text-white">
                {activeVideo.title}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-icon text-zinc-300 hover:bg-zinc-800 hover:text-white"
                aria-label="Close video"
                onClick={() => setActiveVideo(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                className="h-full w-full"
                src={`${activeVideo.url}?autoplay=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default function LessonPage() {
  const { courseId, lessonId } = useParams()
  const nav = useNavigate()
  const qc  = useQueryClient()
  const { user, isInstructor } = useAuth()

  const { data: course } = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => getCourse(courseId).then((response) => response.data),
    enabled: isInstructor,
  })
  const canManage = isInstructor && course?.instructor_id === user?.id
  const { data: lessons = [] }  = useQuery({ queryKey: ['lessons', courseId], queryFn: () => getLessons(courseId).then(r => r.data) })
  const { data: lesson }        = useQuery({ queryKey: ['lesson', courseId, lessonId], queryFn: () => getLesson(courseId, lessonId).then(r => r.data), enabled: !!lessonId })
  const bookmarkQueryKey = ['lesson-bookmark', user?.id, courseId, lessonId]
  const bookmarkQuery = useQuery({
    queryKey: bookmarkQueryKey,
    queryFn: () => getLessonBookmark(courseId, lessonId).then((response) => response.data),
    enabled: !!user?.id && !!courseId && !!lessonId,
  })
  const {
    data: resources = [],
    isLoading: resourcesLoading,
    isError: resourcesError,
  } = useQuery({
    queryKey: ['lesson-resources', courseId, lessonId],
    queryFn: () => getLessonResources(courseId, lessonId).then((response) => response.data),
    enabled: !!courseId && !!lessonId,
  })
  const {
    data: enrollments = [],
    isError: enrollmentsError,
  } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: () => myEnrolled().then(r => r.data),
  })
  const enrollment = enrollments.find((item) => item.course_id === courseId)
  const canDiscuss = !!enrollment || canManage
  const discussionAccessMessage = enrollmentsError
    ? 'Could not verify course access. Please refresh and try again.'
    : 'Enroll in this course to join its discussions.'
  const { data: progress } = useQuery({
    queryKey: ['progress', enrollment?.id],
    queryFn: () => getProgress(enrollment.id).then(r => r.data),
    enabled: !!enrollment,
  })
  const { data: threadHeaders = [] } = useQuery({
    queryKey: ['threads', courseId, lessonId, user?.id],
    queryFn: () => getThreads(courseId, lessonId).then(r => r.data),
    enabled: !!lessonId && canDiscuss,
  })
  const { data: threads = [] } = useQuery({
    queryKey: ['thread-details', courseId, user?.id, threadHeaders.map((thread) => thread.id)],
    queryFn: async () => Promise.all(
      threadHeaders.map((thread) => getThread(courseId, thread.id).then(r => r.data)),
    ),
    enabled: threadHeaders.length > 0 && canDiscuss,
  })

  const complete = useMutation({
    mutationFn: () => completeLesson(enrollment.id, lessonId),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['progress', enrollment?.id] }),
      qc.invalidateQueries({ queryKey: ['my-courses'] }),
    ]),
  })
  const bookmarkMutation = useMutation({
    mutationFn: (saved) => (
      saved
        ? saveLessonBookmark(courseId, lessonId)
        : removeLessonBookmark(courseId, lessonId)
    ),
    onSuccess: (response) => qc.setQueryData(bookmarkQueryKey, response.data),
  })
  const uploadResource = useMutation({
    mutationFn: (file) => uploadLessonResource(courseId, lessonId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lesson-resources', courseId, lessonId] }),
  })
  const deleteResource = useMutation({
    mutationFn: (resourceId) => deleteLessonResource(courseId, lessonId, resourceId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lesson-resources', courseId, lessonId] }),
  })
  const downloadResource = useMutation({
    mutationFn: (resource) => downloadLessonResource(courseId, lessonId, resource.id),
    onSuccess: (response, resource) => {
      const objectUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = resource.file_name
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    },
  })

  const completedIds  = progress?.completions?.map((completion) => completion.lesson_id) ?? []
  const isCompleted   = completedIds.includes(lessonId)
  const currentIndex  = lessons.findIndex(l => String(l.id) === lessonId)
  const prevLesson    = lessons[currentIndex - 1]
  const nextLesson    = lessons[currentIndex + 1]

  async function submitPost(content) {
    let thread = threadHeaders[0]
    if (!thread) {
      const response = await createThread(courseId, {
        title: lesson.title,
        lesson_id: lesson.id,
      })
      thread = response.data
    }
    await createPost(courseId, thread.id, { content })
    await qc.invalidateQueries({ queryKey: ['threads', courseId, lessonId] })
    await qc.invalidateQueries({ queryKey: ['thread-details', courseId] })
  }

  const resourceError =
    uploadResource.error?.response?.data?.detail ??
    deleteResource.error?.response?.data?.detail ??
    downloadResource.error?.response?.data?.detail ??
    (uploadResource.isError ? 'Could not upload resource.' : null) ??
    (deleteResource.isError ? 'Could not remove resource.' : null) ??
    (downloadResource.isError ? 'Could not download resource.' : null) ??
    (resourcesError ? 'Could not load lesson resources.' : null)
  const bookmarkError = bookmarkQuery.isError
    ? 'Could not load saved status for this lesson.'
    : bookmarkMutation.error?.response?.data?.detail
      ?? (bookmarkMutation.isError ? 'Could not update saved status. Please try again.' : null)

  return (
    <div className="max-w-6xl space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 text-sm text-zinc-400">
          <button className="btn btn-ghost btn-sm" onClick={() => nav(`/courses/${courseId}`)}>
            <ArrowLeft size={13} /> Course
          </button>
          <span>/</span>
          <span className="truncate font-medium text-zinc-700 dark:text-zinc-200">{lesson?.title ?? 'Lesson'}</span>
        </div>
        {canManage && lesson && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => nav(`/courses/${courseId}/lessons/${lessonId}/edit`)}
          >
            <Pencil size={13} /> Edit lesson
          </button>
        )}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-4 lg:flex-row">
        {/* Sidebar: lesson list */}
        <div className="w-full min-w-0 lg:sticky lg:top-0 lg:w-56 lg:flex-shrink-0">
          <LessonList
            lessons={lessons}
            currentId={lessonId}
            completedIds={completedIds}
            onSelect={(l) => nav(`/courses/${courseId}/lessons/${l.id}`)}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* CONTENT SECTION */}
          <ContentSection
            courseId={courseId}
            lesson={lesson}
            threads={threads}
            resources={resources}
            resourcesLoading={resourcesLoading}
            isInstructor={canManage}
            canDiscuss={canDiscuss}
            discussionAccessMessage={discussionAccessMessage}
            bookmarkSaved={bookmarkQuery.data?.saved ?? false}
            bookmarkLoading={bookmarkQuery.isLoading}
            bookmarkUnavailable={bookmarkQuery.isError}
            bookmarkPending={bookmarkMutation.isPending}
            bookmarkError={bookmarkError}
            onToggleBookmark={() => bookmarkMutation.mutate(!bookmarkQuery.data?.saved)}
            onRetryBookmark={() => bookmarkQuery.isError && bookmarkQuery.refetch()}
            uploadingResource={uploadResource.isPending}
            deletingResourceId={deleteResource.isPending ? deleteResource.variables : null}
            onCreatePost={submitPost}
            onUploadResource={(file) => uploadResource.mutate(file)}
            onDeleteResource={(resourceId) => deleteResource.mutate(resourceId)}
            onDownloadResource={(resource) => downloadResource.mutate(resource)}
            resourceError={resourceError}
            resourceCount={resources.length}
          />

          {/* Navigation row */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => prevLesson && nav(`/courses/${courseId}/lessons/${prevLesson.id}`)}
              disabled={!prevLesson}
            >
              <ArrowLeft size={14} /> Previous
            </button>

            <button
              className={`btn btn-sm ${isCompleted ? 'btn-secondary' : 'btn-emerald'}`}
              onClick={() => complete.mutate()}
              disabled={!enrollment || isCompleted || complete.isPending}
            >
              <CircleCheck size={14} />
              {isCompleted ? 'Completed ✓' : !enrollment ? 'Enroll to track progress' : complete.isPending ? 'Saving…' : 'Mark complete'}
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={() => nextLesson && nav(`/courses/${courseId}/lessons/${nextLesson.id}`)}
              disabled={!nextLesson}
            >
              Next <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

    </div>
  )
}