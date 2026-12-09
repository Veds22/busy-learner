import React, { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquare } from 'lucide-react'
import { getCourse, getCourses } from '../../api/courses'
import { myEnrolled } from '../../api/enrollments'
import { createPost, deletePost, getThread, getThreads } from '../../api/discussions'
import ThreadList from '../../components/discussions/ThreadList'
import { useAuth } from '../../hooks/useAuth'

export default function DiscussionsPage() {
  const [courseFilter, setCourseFilter] = useState('')
  const qc = useQueryClient()
  const { user, isInstructor } = useAuth()

  const { data: courses = [] } = useQuery({
    queryKey: ['discussion-courses', user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (isInstructor) {
        const { data } = await getCourses({ instructor_id: user.id, page_size: 100 })
        return data.items
      }
      const { data: enrollments } = await myEnrolled()
      return Promise.all(enrollments.map(({ course_id }) =>
        getCourse(course_id).then((response) => response.data),
      ))
    },
  })

  const { data: allThreads = [] } = useQuery({
    queryKey: ['all-discussions', courses.map((course) => course.id)],
    enabled: courses.length > 0,
    queryFn: async () => {
      const results = await Promise.all(courses.map(async (course) => {
        const { data: headers } = await getThreads(course.id)
        const threads = await Promise.all(headers.map((thread) =>
          getThread(course.id, thread.id).then((response) => response.data),
        ))
        return threads.map((thread) => ({ ...thread, course_title: course.title }))
      }))
      return results.flat()
    },
  })
  const threads = allThreads.filter((thread) =>
    !courseFilter || thread.course_id === courseFilter,
  )

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
            <MessageSquare size={18} className="text-brand-600 dark:text-brand-300" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Discussions</h1>
            <p className="text-sm text-zinc-400">{threads.reduce((total, thread) => total + thread.posts.length, 0)} posts</p>
          </div>
        </div>
        <select
          className="field w-full sm:w-48"
          value={courseFilter}
          onChange={e => setCourseFilter(e.target.value)}
          aria-label="Filter by course"
        >
          <option value="">All courses</option>
          {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-6">
        {threads.map((thread) => (
          <div key={thread.id} className="card space-y-4">
            <div>
              <p className="text-xs text-zinc-400 font-medium uppercase tracking-wide">{thread.course_title}</p>
              <h2 className="text-sm font-semibold mt-0.5">{thread.title}</h2>
            </div>
            <ThreadList
              threads={[thread]}
              canModerate={isInstructor}
              onCreatePost={(activeThread, text) =>
                createPost(activeThread.course_id, activeThread.id, { content: text }).then(() =>
                  qc.invalidateQueries({ queryKey: ['all-discussions'] })
                )
              }
              onDeletePost={(activeThread, postId) =>
                deletePost(activeThread.course_id, activeThread.id, postId).then(() =>
                  qc.invalidateQueries({ queryKey: ['all-discussions'] })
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