"""
Pydantic schemas for discussions.
Matches models/discussion.py: DiscussionThread, DiscussionPost.
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


# ── Threads ───────────────────────────────────────────────────────────────────

class ThreadCreate(BaseModel):
    title: str
    lesson_id: Optional[UUID] = None  # None = course-level thread


class ThreadOut(BaseModel):
    id: UUID
    course_id: UUID
    lesson_id: Optional[UUID] = None
    created_by: UUID
    title: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Posts ─────────────────────────────────────────────────────────────────────

class PostCreate(BaseModel):
    content: str
    parent_post_id: Optional[UUID] = None  # for one-level nesting


class PostOut(BaseModel):
    id: UUID
    thread_id: UUID
    author_id: UUID
    author_name: str
    content: str
    parent_post_id: Optional[UUID] = None
    is_deleted: bool
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime