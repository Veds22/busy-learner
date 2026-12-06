import React, { useState, useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { useSSE } from '../../hooks/useSSE'
import StreamingText from './StreamingText'

function Message({ msg }) {
  if (msg.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="bg-brand-600 text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm max-w-[80%] leading-relaxed">
          {msg.content}
        </div>
      </div>
    )
  }
  return (
    <div className="flex gap-2 items-end">
      <div className="w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0 mb-0.5" aria-hidden="true">
        <span className="text-white text-[10px]">✦</span>
      </div>
      <div className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm max-w-[85%] leading-relaxed">
        {msg.streaming
          ? <StreamingText text={msg.content} streaming={true} />
          : msg.content}
      </div>
    </div>
  )
}

export default function AIChat({ mode = 'recommend', courseId, lessonId }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! Ask me anything about courses or lesson content.', streaming: false },
  ])
  const [input, setInput] = useState('')
  const { text, streaming, send, reset } = useSSE()
  const bottomRef = useRef(null)
  const streamingRef = useRef(false)

  // Append streaming response as a live message
  useEffect(() => {
    if (!streaming && !text) return
    setMessages((prev) => {
      const last = prev[prev.length - 1]
      if (last?.role === 'assistant' && last.streaming) {
        return [...prev.slice(0, -1), { ...last, content: text, streaming }]
      }
      return [...prev, { role: 'assistant', content: text, streaming }]
    })
  }, [text, streaming])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    const q = input.trim()
    if (!q || streaming) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: q }])
    send({ mode, question: q, courseId, lessonId })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" aria-live="polite" aria-label="AI chat messages">
        {messages.map((m, i) => <Message key={i} msg={m} />)}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex gap-2">
          <input
            className="field flex-1 text-sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === 'recommend' ? 'Which course should I take?' : 'Ask about this lesson…'}
            aria-label="Ask AI a question"
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend() }}
            disabled={streaming}
          />
          <button
            className="btn btn-primary btn-icon"
            onClick={handleSend}
            disabled={!input.trim() || streaming}
            aria-label="Send message"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}