import React, { useState } from 'react'
import { Send } from 'lucide-react'

export default function PostComposer({ onSubmit, placeholder = 'Write a comment…', loading }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!text.trim()) return
    onSubmit(text.trim())
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-end">
      <textarea
        className="field flex-1 resize-none"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label="Write a comment"
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e) } }}
      />
      <button type="submit" className="btn btn-primary btn-icon" disabled={!text.trim() || loading} aria-label="Post comment">
        <Send size={14} />
      </button>
    </form>
  )
}