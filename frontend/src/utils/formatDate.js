export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const fmtRelative = (d) => {
  const mins = Math.floor((Date.now() - new Date(d)) / 60000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return days < 7 ? `${days}d ago` : fmtDate(d)
}

export const fmtDuration = (secs) =>
  `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`

export const pct = (done, total) =>
  total === 0 ? 0 : Math.round((done / total) * 100)