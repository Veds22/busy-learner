"""
Pydantic schemas for lesson CRUD.
Matches models/lesson.py: position (int), course_id, content.
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel


class LessonCreate(BaseModel):
    title: str
    content: Optional[str] = None
    # position is auto-assigned (max + 1) if omitted
    position: Optional[int] = None


class LessonUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None


class LessonOut(BaseModel):
    id: UUID
    course_id: UUID
    title: str
    content: Optional[str] = None
    position: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LessonReorderRequest(BaseModel):
    """List of lesson IDs in the desired order (must be all lessons of the course)."""
    lesson_ids: list[UUID]