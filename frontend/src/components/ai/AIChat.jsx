import React, { useState, useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { useSSE } from '../../hooks/useSSE'
import { useAIChatStore } from '../../store/aiChatStore'
import StreamingText from './StreamingText'

const EMPTY_MESSAGES = []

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
  const conversationKey = mode === 'lesson_qa' && lessonId
    ? `lesson:${lessonId}`
    : mode
  const messages = useAIChatStore((state) => state.conversations[conversationKey] ?? EMPTY_MESSAGES)
  const addMessage = useAIChatStore((state) => state.addMessage)
  const updateAssistantMessage = useAIChatStore((state) => state.updateAssistantMessage)
  const [input, setInput] = useState('')
  const { text, streaming, error, send } = useSSE()
  const bottomRef = useRef(null)
  const activeConversationRef = useRef(conversationKey)

  // Append streaming response as a live message
  useEffect(() => {
    if (!text) return
    updateAssistantMessage(activeConversationRef.current, text, streaming)
  }, [text, streaming, updateAssistantMessage])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend() {
    const q = input.trim()
    if (!q || streaming || (mode === 'lesson_qa' && !lessonId)) return
    setInput('')
    activeConversationRef.current = conversationKey
    const history = messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-20)
      .map(({ role, content }) => ({ role, content }))
    addMessage(conversationKey, { role: 'user', content: q, streaming: false })
    send({ mode, question: q, courseId, lessonId, history })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Messages */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4" aria-live="polite" aria-label="AI chat messages">
        {messages.length === 0 && (
          <Message msg={{ role: 'assistant', content: 'Hi! Ask me anything about courses or lesson content.', streaming: false }} />
        )}
        {messages.map((m, i) => <Message key={i} msg={m} />)}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex-shrink-0 border-t border-zinc-200 p-3 dark:border-zinc-700">
        {error && <p className="mb-2 text-xs text-red-600 dark:text-red-400" role="alert">{error}</p>}
        <div className="flex gap-2">
          <input
            className="field flex-1 text-sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === 'recommend'
              ? 'Which course should I take?'
              : lessonId ? 'Ask about this lesson…' : 'Select a lesson first…'}
            aria-label="Ask AI a question"
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend() }}
            disabled={streaming || (mode === 'lesson_qa' && !lessonId)}
          />
          <button
            className="btn btn-primary btn-icon"
            onClick={handleSend}
            disabled={!input.trim() || streaming || (mode === 'lesson_qa' && !lessonId)}
            aria-label="Send message"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}