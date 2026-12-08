"""
Pydantic schemas for course CRUD.
Matches models/course.py: CourseStatus enum, instructor_id, can_transition_to().
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel

from app.models.course import CourseStatus


class CourseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None


class CourseOut(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    status: CourseStatus
    instructor_id: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CourseStatusUpdate(BaseModel):
    status: CourseStatus