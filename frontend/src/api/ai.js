import { apiBaseURL } from './axios'

export async function askAI({ mode, question, courseId, lessonId, history = [] }, onChunk, onDone, onError) {
  try {
    const raw = localStorage.getItem('bl-auth')
    const token = raw ? JSON.parse(raw)?.state?.token : null
    const res = await fetch(`${apiBaseURL}/ai/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ mode, question, course_id: courseId, lesson_id: lessonId, history }),
    })

    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new Error(
        typeof body?.detail === 'string' ? body.detail : `AI request failed (HTTP ${res.status}).`,
      )
    }
    if (!res.body) throw new Error('AI response stream was empty.')

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let eventName = 'message'
    let dataLines = []
    let doneNotified = false

    function dispatchEvent() {
      if (!dataLines.length) {
        eventName = 'message'
        return
      }

      const data = dataLines.join('\n')
      if (data === '[DONE]') {
        if (!doneNotified) onDone?.()
        doneNotified = true
      } else if (eventName === 'error') {
        onError?.(data)
      } else {
        onChunk?.(data.replace(/\\n/g, '\n'))
      }

      eventName = 'message'
      dataLines = []
    }

    function processLine(line) {
      if (!line) {
        dispatchEvent()
        return
      }
      if (line.startsWith(':')) return

      const separator = line.indexOf(':')
      const field = separator < 0 ? line : line.slice(0, separator)
      let value = separator < 0 ? '' : line.slice(separator + 1)
      if (value.startsWith(' ')) value = value.slice(1)

      if (field === 'event') eventName = value
      if (field === 'data') dataLines.push(value)
    }

    while (true) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      lines.forEach((line) => processLine(line.endsWith('\r') ? line.slice(0, -1) : line))
      if (done) {
        if (buffer) processLine(buffer.endsWith('\r') ? buffer.slice(0, -1) : buffer)
        dispatchEvent()
        break
      }
    }
    if (!doneNotified) onDone?.()
  } catch (err) {
    onError?.(err instanceof Error ? err.message : 'AI request failed.')
  }
}