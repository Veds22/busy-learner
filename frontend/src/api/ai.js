export async function askAI({ mode, question, courseId, lessonId }, onChunk, onDone, onError) {
  const raw   = localStorage.getItem('bl-auth')
  const token = raw ? JSON.parse(raw)?.state?.token : null
  const base  = import.meta.env.VITE_API_URL ?? '/api'

  try {
    const res = await fetch(`${base}/ai/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ mode, question, course_id: courseId, lesson_id: lessonId }),
    })

    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    const reader  = res.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) { onDone?.(); break }
      decoder.decode(value).split('\n').forEach((line) => {
        if (line.startsWith('data: ')) {
          try { onChunk?.(JSON.parse(line.slice(6)).text) } catch {}
        }
      })
    }
  } catch (err) {
    onError?.(err.message)
  }
}