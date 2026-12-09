import React from 'react'

export default function CourseFilters({ params, onChange }) {
  const set = (key, val) => onChange({ ...params, [key]: val, page: 1 })
  return (
    <div className="flex flex-wrap gap-3 items-center">
      <div className="relative">
        <input
          type="search"
          value={params.q ?? ''}
          onChange={(e) => set('q', e.target.value)}
          placeholder="Search courses…"
          className="field w-56 pl-3"
          aria-label="Search courses"
        />
      </div>
      <input
        type="search"
        value={params.category ?? ''}
        onChange={(e) => set('category', e.target.value)}
        placeholder="Filter by category…"
        className="field w-48"
        aria-label="Filter by category"
      />
      <select className="field w-36" value={params.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Filter by status">
        <option value="">All statuses</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
        <option value="archived">Archived</option>
      </select>
      <select className="field w-40" value={params.sort_by ?? 'enrollment_count'} onChange={(e) => set('sort_by', e.target.value)} aria-label="Sort by">
        <option value="enrollment_count">Most popular</option>
        <option value="created_at">Newest</option>
        <option value="title">Title A–Z</option>
      </select>
    </div>
  )
}