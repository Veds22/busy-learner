"""
Pydantic schemas for lesson CRUD.
Matches models/lesson.py: position (int), course_id, content.
"""
from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl


class LessonCreate(BaseModel):
    title: str
    content: Optional[str] = None
    # Omitted positions append the lesson; explicit positions insert it in order.
    position: Optional[int] = Field(default=None, ge=1)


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


class LessonResourceOut(BaseModel):
    id: UUID
    lesson_id: UUID
    kind: Literal["file", "link"]
    title: str
    url: Optional[HttpUrl] = None
    file_name: Optional[str] = None
    content_type: Optional[str] = None
    size_bytes: Optional[int] = None
    created_at: datetime


class LessonResourceLinkCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    url: HttpUrl


class LessonReorderRequest(BaseModel):
    """List of lesson IDs in the desired order (must be all lessons of the course)."""
    lesson_ids: list[UUID]