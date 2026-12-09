import React, { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import PostItem from './PostItem'
import PostComposer from './PostComposer'

export default function ThreadList({
  threads = [],
  onCreatePost,
  onDeletePost,
  canModerate = false,
}) {
  const [openThread, setOpenThread] = useState(null)

  if (!threads.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-zinc-400">
        <MessageSquarePlus size={28} />
        <p className="text-sm">No discussions yet. Start the conversation!</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {threads.map((thread) => (
        <div key={thread.id} className="flex flex-col gap-3">
          {thread.title && <h3 className="text-sm font-semibold">{thread.title}</h3>}
          {thread.posts?.map((post) => (
            <PostItem
              key={post.id}
              post={post}
              canModerate={canModerate}
              onReply={() => setOpenThread(openThread === thread.id ? null : thread.id)}
              onDelete={(id) => onDeletePost?.(thread, id)}
            />
          ))}
          {openThread === thread.id && (
            <div className="pl-11">
              <PostComposer
                placeholder="Reply to thread…"
                onSubmit={(text) => { onCreatePost?.(thread, text); setOpenThread(null) }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}