import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageSquare } from 'lucide-react'
import { getThreads, createPost, deletePost } from '../../api/discussions'
import ThreadList from '../../components/discussions/ThreadList'
import PostComposer from '../../components/discussions/PostComposer'

const MOCK_THREADS = [
  {
    id: 1,
    lesson_title: 'Lesson 3: Functions',
    course_title: 'Intro to Python',
    posts: [
      { id: 1, author_name: 'Jane D.', author_id: 2, content: 'When should I use a lambda vs a regular function?', created_at: new Date(Date.now() - 7200000).toISOString(), likes: 4, is_deleted: false },
      { id: 2, author_name: 'Mike K.', author_id: 1, content: 'Use lambdas for short one-off functions in map()/filter(). For reusable logic, use def.', created_at: new Date(Date.now() - 3600000).toISOString(), likes: 7, is_deleted: false, is_instructor: true },
    ],
  },
  {
    id: 2,
    lesson_title: 'Lesson 2: JOINs',
    course_title: 'SQL for Beginners',
    posts: [
      { id: 3, author_name: 'Sam R.', author_id: 3, content: 'What is the difference between INNER JOIN and LEFT JOIN?', created_at: new Date(Date.now() - 18000000).toISOString(), likes: 2, is_deleted: false },
    ],
  },
]

export default function DiscussionsPage() {
  const [courseFilter, setCourseFilter] = useState('')
  const qc = useQueryClient()

  // Using mock for demo; replace lessonId with real param in a scoped view
  const threads = MOCK_THREADS.filter(t =>
    !courseFilter || t.course_title === courseFilter
  )

  const courses = [...new Set(MOCK_THREADS.map(t => t.course_title))]

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
            <MessageSquare size={18} className="text-brand-600 dark:text-brand-300" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Discussions</h1>
            <p className="text-sm text-zinc-400">{threads.reduce((a, t) => a + t.posts.length, 0)} posts</p>
          </div>
        </div>
        <select
          className="field w-48"
          value={courseFilter}
          onChange={e => setCourseFilter(e.target.value)}
          aria-label="Filter by course"
        >
          <option value="">All courses</option>
          {courses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-6">
        {threads.map((thread) => (
          <div key={thread.id} className="card space-y-4">
            <div>
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">{thread.course_title}</p>
              <h2 className="text-sm font-semibold mt-0.5">{thread.lesson_title}</h2>
            </div>
            <ThreadList
              threads={[thread]}
              onCreatePost={(threadId, text) =>
                createPost(threadId, { content: text }).then(() =>
                  qc.invalidateQueries({ queryKey: ['threads'] })
                )
              }
              onDeletePost={(postId) =>
                deletePost(postId).then(() =>
                  qc.invalidateQueries({ queryKey: ['threads'] })
                )
              }
            />
          </div>
        ))}

        {threads.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-16 text-zinc-400">
            <MessageSquare size={32} />
            <p className="text-sm">No discussions found.</p>
          </div>
        )}
      </div>
    </div>
  )
}