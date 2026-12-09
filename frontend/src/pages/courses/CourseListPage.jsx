import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useCourses } from '../../hooks/useCourses'
import CourseCard from '../../components/courses/CourseCard'
import CourseFilters from '../../components/courses/CourseFilters'
import { useAuth } from '../../hooks/useAuth'

export default function CourseListPage() {
  const nav = useNavigate()
  const { isInstructor } = useAuth()
  const [params, setParams] = useState({ category: '', status: 'published', sort_by: 'enrollment_count', page: 1, page_size: 12 })
  const { data, isLoading } = useCourses(params)
  const courses = data?.items ?? []
  const total   = data?.total ?? 0

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Discover courses</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-400">{total} courses found</span>
          {isInstructor && (
            <button className="btn btn-primary btn-sm" onClick={() => nav('/courses/new')}>
              <Plus size={14} /> Create course
            </button>
          )}
        </div>
      </div>

      <CourseFilters params={params} onChange={setParams} />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card-sm h-52 animate-pulse bg-zinc-100 dark:bg-zinc-800" />
          ))}
        </div>
      ) : courses.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {courses.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-16 text-zinc-400">
          <p className="text-base font-medium">No courses found</p>
          <p className="text-sm">Try adjusting your filters.</p>
        </div>
      )}

      {/* Pagination */}
      {total > params.page_size && (
        <div className="flex items-center justify-center gap-2">
          <button className="btn btn-secondary btn-sm" onClick={() => setParams(p => ({ ...p, page: p.page - 1 }))} disabled={params.page === 1}>← Prev</button>
          <span className="text-sm text-zinc-400">Page {params.page}</span>
          <button className="btn btn-secondary btn-sm" onClick={() => setParams(p => ({ ...p, page: p.page + 1 }))} disabled={params.page * params.page_size >= total}>Next →</button>
        </div>
      )}
    </div>
  )
}