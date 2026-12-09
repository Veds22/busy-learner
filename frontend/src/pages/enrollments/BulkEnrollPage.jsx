import React, { useState } from 'react'
import { Users, Download, CheckCircle, AlertCircle, HelpCircle } from 'lucide-react'
import { useCourses } from '../../hooks/useCourses'
import { bulkEnroll, exportCSV } from '../../api/enrollments'
import { downloadBlob } from '../../utils/csvDownload'
import { useAuth } from '../../hooks/useAuth'

const STATUS_META = {
  newly_enrolled:  { label: 'Newly enrolled',  Icon: CheckCircle,  cls: 'tag-emerald' },
  already_enrolled:{ label: 'Already enrolled', Icon: AlertCircle,  cls: 'tag-amber'  },
  unknown:         { label: 'Unknown user',      Icon: HelpCircle,  cls: 'tag-red'    },
}

export default function BulkEnrollPage() {
  const [courseId,  setCourseId]  = useState('')
  const [emails,    setEmails]    = useState('')
  const [results,   setResults]   = useState([])
  const [loading,   setLoading]   = useState(false)
  const [exporting, setExporting] = useState(false)
  const { user }                  = useAuth()
  const { data }                  = useCourses(
    { status: 'published', instructor_id: user?.id },
    !!user?.id,
  )
  const courses                   = data?.items ?? []

  async function handleEnroll(e) {
    e.preventDefault()
    if (!courseId || !emails.trim()) return
    setLoading(true)
    setResults([])
    try {
      const list = emails.split('\n').map(e => e.trim()).filter(Boolean)
      const { data: res } = await bulkEnroll({ course_id: courseId, emails: list })
      setResults(res.results)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleExport() {
    if (!courseId) return
    setExporting(true)
    try {
      const { data: blob } = await exportCSV(courseId)
      downloadBlob(blob, `enrollments-${courseId}.csv`)
    } finally {
      setExporting(false)
    }
  }

  const summary = results.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
          <Users size={18} className="text-brand-600 dark:text-brand-300" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Bulk enroll</h1>
          <p className="text-sm text-zinc-400">Enroll multiple learners at once</p>
        </div>
      </div>

      <form onSubmit={handleEnroll} className="card flex flex-col gap-4">
        {/* Course picker */}
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="bulk-course">Course</label>
          <select
            id="bulk-course"
            className="field"
            value={courseId}
            onChange={e => setCourseId(e.target.value)}
            required
          >
            <option value="">Select a course…</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>

        {/* Email textarea */}
        <div>
          <label className="block text-sm font-medium mb-1.5" htmlFor="bulk-emails">
            Email addresses <span className="text-zinc-400 font-normal">(one per line)</span>
          </label>
          <textarea
            id="bulk-emails"
            className="field resize-y font-mono text-xs"
            rows={6}
            placeholder={'alice@example.com\nbob@example.com\ncarol@example.com'}
            value={emails}
            onChange={e => setEmails(e.target.value)}
            required
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={loading || !courseId}>
            <Users size={14} />
            {loading ? 'Enrolling…' : 'Enroll learners'}
          </button>
          <button
            type="button"
            className="btn btn-secondary justify-center sm:flex-1"
            onClick={handleExport}
            disabled={!courseId || exporting}
            title="Export current enrollments as CSV"
          >
            <Download size={14} />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </form>

      {/* Results */}
      {results.length > 0 && (
        <div className="card space-y-4">
          {/* Summary chips */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary).map(([status, count]) => {
              const m = STATUS_META[status]
              return m ? (
                <span key={status} className={`tag ${m.cls} gap-1.5`}>
                  <m.Icon size={11} />
                  {count} {m.label}
                </span>
              ) : null
            })}
          </div>

          {/* Per-address table */}
          <div className="overflow-x-auto">
          <table className="tbl min-w-[420px] text-xs" aria-label="Bulk enroll results">
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => {
                const m = STATUS_META[r.status]
                return (
                  <tr key={i}>
                    <td className="font-mono">{r.email}</td>
                    <td>
                      {m && (
                        <span className={`tag ${m.cls} gap-1`}>
                          <m.Icon size={10} /> {m.label}
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}