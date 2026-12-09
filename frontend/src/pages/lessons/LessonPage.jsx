import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CircleCheck, Bookmark, Download, Send, Play, Pause, Expand, Captions } from 'lucide-react'
import { getLesson, getLessons } from '../../api/lessons'
import { completeLesson, getProgress } from '../../api/progress'
import { myEnrolled } from '../../api/enrollments'
import { getThreads, getThread, createThread, createPost } from '../../api/discussions'
import LessonList from '../../components/lessons/LessonList'
import ThreadList from '../../components/discussions/ThreadList'
import PostComposer from '../../components/discussions/PostComposer'
import AIWidget from '../../components/ai/AIWidget'

function VideoSection({ lesson }) {
  const [playing, setPlaying] = useState(false)
  const [progress, setProg]   = useState(38)

  return (
    <section className="video-surface" aria-label="Lesson video">
      {/* Player */}
      <div
        className="relative aspect-video bg-[#0A0A14] flex items-center justify-center cursor-pointer group"
        onClick={() => setPlaying(!playing)}
        role="button"
        aria-label={playing ? 'Pause video' : 'Play video'}
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setPlaying(!playing)}
      >
        {/* Faux thumbnail */}
        <div className="absolute inset-0 flex items-center justify-center select-none">
          <div className="bg-black/55 rounded-xl px-8 py-5 font-mono text-sm leading-relaxed text-slate-200 text-left">
            <span className="text-indigo-400">def</span>{' '}
            <span className="text-emerald-400">add_numbers</span>(a, b):<br />
            &nbsp;&nbsp;<span className="text-indigo-400">return</span> a + b<br /><br />
            result = add_numbers(<span className="text-amber-300">10</span>, <span className="text-amber-300">25</span>)<br />
            <span className="text-indigo-400">print</span>(result)&nbsp;
            <span className="text-zinc-500"># → 35</span>
          </div>
        </div>

        {/* Play overlay */}
        <div className={`absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity duration-200 ${playing ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'}`}>
          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg pl-1" aria-hidden="true">
            {playing ? <Pause size={22} className="text-brand-600" /> : <Play size={22} className="text-brand-600" />}
          </div>
        </div>
      </div>

      {/* Controls bar */}
      <div className="px-4 py-3 flex items-center gap-3 border-t border-brand-200 dark:border-brand-700">
        <div className="flex items-center gap-1.5">
          <button onClick={() => setPlaying(!playing)} className="w-7 h-7 rounded-md flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 hover:bg-brand-200 dark:hover:bg-brand-800 transition-all" aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={13} /> : <Play size={13} />}
          </button>
        </div>

        {/* Scrubber */}
        <span className="text-xs text-brand-600 dark:text-brand-300 font-medium tabular-nums">4:38</span>
        <div className="flex-1 relative h-1 bg-brand-200 dark:bg-brand-800 rounded-full cursor-pointer" role="slider" aria-label="Video progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setProg(Math.round(((e.clientX - r.left) / r.width) * 100)) }}>
          <div className="h-full bg-brand-600 rounded-full" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs text-brand-600 dark:text-brand-300 font-medium tabular-nums">12:10</span>

        <div className="flex items-center gap-1">
          <button className="w-7 h-7 rounded-md flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 hover:bg-brand-200 transition-all" aria-label="Captions"><Captions size={13} /></button>
          <button className="w-7 h-7 rounded-md flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 hover:bg-brand-200 transition-all text-[11px] font-semibold" aria-label="Playback speed">1×</button>
          <button className="w-7 h-7 rounded-md flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 hover:bg-brand-200 transition-all" aria-label="Fullscreen"><Expand size={13} /></button>
        </div>
      </div>
    </section>
  )
}

function ContentSection({ lesson, threads, onCreatePost }) {
  const [tab, setTab] = useState('notes')

  const TABS = [
    { id: 'notes',      label: 'Notes' },
    { id: 'resources',  label: 'Resources' },
    { id: 'discussion', label: 'Discussion', count: threads?.length },
  ]

  return (
    <section className="content-surface" aria-label="Lesson content">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h2 className="text-base font-semibold tracking-tight">{lesson?.title ?? 'Lesson'}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {lesson?.created_at && 'Published recently'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary btn-sm"><Bookmark size={13} /> Save</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 px-2">
        {TABS.map(({ id, label, count }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-all border-b-2 ${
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
          <div className="prose-sm text-zinc-700 dark:text-zinc-300 leading-relaxed space-y-3 text-sm">
            <p>{lesson?.content ?? 'Lesson notes will appear here once the lesson content is loaded from the backend.'}</p>
            <div className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-4 font-mono text-xs leading-relaxed">
              <span className="text-indigo-500">def</span>{' '}
              <span className="text-emerald-500">greet</span>(name, greeting=
              <span className="text-amber-500">"Hello"</span>):<br />
              &nbsp;&nbsp;<span className="text-indigo-500">return</span>{' '}
              <span className="text-amber-500">f"&#123;greeting&#125;, &#123;name&#125;!"</span><br /><br />
              <span className="text-zinc-400"># Outputs: Hello, Alice!</span>
            </div>
            <p>Functions can accept <strong>parameters</strong> and return values using the <code className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-1 py-px text-[12px]">return</code> keyword. Default parameters make arguments optional when calling the function.</p>
          </div>
        )}
        {tab === 'resources' && (
          <div className="space-y-3">
            {[
              { name: 'Cheatsheet.pdf', size: '234 KB', type: 'PDF', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
              { name: 'exercise-files.zip', size: '12 KB', type: 'ZIP', color: 'text-brand-500 bg-brand-50 dark:bg-brand-900/20' },
            ].map((f) => (
              <div key={f.name} className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${f.color}`}>{f.type}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{f.name}</p>
                  <p className="text-xs text-zinc-400">{f.size}</p>
                </div>
                <button className="btn btn-secondary btn-sm"><Download size={12} /> Download</button>
              </div>
            ))}
          </div>
        )}
        {tab === 'discussion' && (
          <div className="space-y-5">
            <ThreadList threads={threads ?? []} />
            <PostComposer placeholder="Start a discussion…" onSubmit={onCreatePost} />
          </div>
        )}
      </div>
    </section>
  )
}

export default function LessonPage() {
  const { courseId, lessonId } = useParams()
  const nav = useNavigate()
  const qc  = useQueryClient()

  const { data: lessons = [] }  = useQuery({ queryKey: ['lessons', courseId], queryFn: () => getLessons(courseId).then(r => r.data) })
  const { data: lesson }        = useQuery({ queryKey: ['lesson', courseId, lessonId], queryFn: () => getLesson(courseId, lessonId).then(r => r.data), enabled: !!lessonId })
  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: () => myEnrolled().then(r => r.data),
  })
  const enrollment = enrollments.find((item) => item.course_id === courseId)
  const { data: progress } = useQuery({
    queryKey: ['progress', enrollment?.id],
    queryFn: () => getProgress(enrollment.id).then(r => r.data),
    enabled: !!enrollment,
  })
  const { data: threadHeaders = [] } = useQuery({
    queryKey: ['threads', courseId, lessonId],
    queryFn: () => getThreads(courseId, lessonId).then(r => r.data),
    enabled: !!lessonId,
  })
  const { data: threads = [] } = useQuery({
    queryKey: ['thread-details', courseId, threadHeaders.map((thread) => thread.id)],
    queryFn: async () => Promise.all(
      threadHeaders.map((thread) => getThread(courseId, thread.id).then(r => r.data)),
    ),
    enabled: threadHeaders.length > 0,
  })

  const complete = useMutation({
    mutationFn: () => completeLesson(enrollment.id, lessonId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['progress', enrollment?.id] }),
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

  return (
    <div className="max-w-6xl space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-zinc-400">
        <button className="btn btn-ghost btn-sm" onClick={() => nav(`/courses/${courseId}`)}>
          <ArrowLeft size={13} /> Course
        </button>
        <span>/</span>
        <span className="text-zinc-700 dark:text-zinc-200 font-medium truncate">{lesson?.title ?? 'Lesson'}</span>
      </div>

      <div className="flex gap-4 items-start">
        {/* Sidebar: lesson list */}
        <div className="w-56 flex-shrink-0 sticky top-0">
          <LessonList
            lessons={lessons}
            currentId={lessonId}
            completedIds={completedIds}
            onSelect={(l) => nav(`/courses/${courseId}/lessons/${l.id}`)}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* VIDEO SECTION */}
          <VideoSection lesson={lesson} />

          {/* CONTENT SECTION */}
          <ContentSection lesson={lesson} threads={threads} onCreatePost={submitPost} />

          {/* Navigation row */}
          <div className="flex items-center justify-between">
            <button
              className="btn btn-secondary"
              onClick={() => prevLesson && nav(`/courses/${courseId}/lessons/${prevLesson.id}`)}
              disabled={!prevLesson}
            >
              <ArrowLeft size={14} /> Previous
            </button>

            <button
              className={`btn ${isCompleted ? 'btn-secondary' : 'btn-emerald'}`}
              onClick={() => complete.mutate()}
              disabled={!enrollment || isCompleted || complete.isPending}
            >
              <CircleCheck size={14} />
              {isCompleted ? 'Completed ✓' : !enrollment ? 'Enroll to track progress' : complete.isPending ? 'Saving…' : 'Mark complete'}
            </button>

            <button
              className="btn btn-primary"
              onClick={() => nextLesson && nav(`/courses/${courseId}/lessons/${nextLesson.id}`)}
              disabled={!nextLesson}
            >
              Next <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* AI Widget scoped to this lesson */}
      <AIWidget mode="lesson_qa" courseId={courseId} lessonId={lessonId} />
    </div>
  )
}