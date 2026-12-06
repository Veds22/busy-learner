import { useState, useCallback, useRef } from 'react'
import { askAI } from '../api/ai'

export function useSSE() {
  const [text, setText]         = useState('')
  const [streaming, setStream]  = useState(false)
  const [error, setError]       = useState(null)
  const abortRef                = useRef(false)

  const send = useCallback(async (payload) => {
    setText('')
    setError(null)
    setStream(true)
    abortRef.current = false

    await askAI(
      payload,
      (chunk) => { if (!abortRef.current) setText((p) => p + chunk) },
      ()      => { setStream(false) },
      (msg)   => { setError(msg); setStream(false) },
    )
  }, [])

  const reset = useCallback(() => {
    abortRef.current = true
    setText('')
    setStream(false)
    setError(null)
  }, [])

  return { text, streaming, error, send, reset }
}