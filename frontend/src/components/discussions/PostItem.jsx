import React from 'react'
import { ThumbsUp, Reply, Trash2 } from 'lucide-react'
import { fmtRelative } from '../../utils/formatDate'
import { useAuth } from '../../hooks/useAuth'

export default function PostItem({ post, onReply, onDelete }) {
  const { user, isInstructor } = useAuth()
  const canDelete = isInstructor || post.author_id === user?.id
  const initials  = (post.author_name ?? 'U').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xs font-semibold flex-shrink-0 mt-0.5" aria-hidden="true">
        {initials}
      </div>
      <div className="flex-1">
        <div className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl rounded-tl-none px-4 py-3">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-sm font-medium">{post.author_name}</span>
            {post.is_instructor && <span className="tag tag-indigo text-[11px] py-0">Instructor</span>}
            <span className="text-xs text-zinc-400">{fmtRelative(post.created_at)}</span>
            {post.is_deleted && <span className="text-xs text-zinc-400 italic">(deleted)</span>}
          </div>
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
            {post.is_deleted ? <em className="text-zinc-400">This post was removed.</em> : post.content}
          </p>
        </div>
        {!post.is_deleted && (
          <div className="flex gap-1 mt-1 ml-1">
            <button className="btn btn-ghost btn-sm text-xs gap-1" aria-label={`${post.likes ?? 0} likes`}>
              <ThumbsUp size={12} /> {post.likes ?? 0}
            </button>
            {onReply && (
              <button className="btn btn-ghost btn-sm text-xs gap-1" onClick={() => onReply(post)}>
                <Reply size={12} /> Reply
              </button>
            )}
            {canDelete && (
              <button className="btn btn-ghost btn-sm text-xs gap-1 text-red-500 hover:text-red-600" onClick={() => onDelete?.(post.id)} aria-label="Delete post">
                <Trash2 size={12} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}