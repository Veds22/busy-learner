import React from 'react'

const MAP = {
  draft:       { label: 'Draft',      cls: 'tag-neutral' },
  published:   { label: 'Published',  cls: 'tag-emerald' },
  archived:    { label: 'Archived',   cls: 'tag-red'     },
  not_started: { label: 'Not started',cls: 'tag-neutral' },
  in_progress: { label: 'In progress',cls: 'tag-indigo'  },
  completed:   { label: 'Completed',  cls: 'tag-emerald' },
}

export default function StatusBadge({ status }) {
  const { label, cls } = MAP[status] ?? { label: status, cls: 'tag-neutral' }
  return <span className={`tag ${cls}`}>{label}</span>
}