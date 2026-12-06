import React from 'react'

export default function StreamingText({ text, streaming }) {
  return (
    <span>
      {text}
      {streaming && (
        <span
          className="inline-block w-[7px] h-[14px] bg-brand-500 rounded-sm align-middle ml-0.5 animate-pulse"
          aria-hidden="true"
        />
      )}
    </span>
  )
}