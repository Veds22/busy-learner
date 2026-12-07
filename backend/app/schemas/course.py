import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, model_validator

from app.models.course import CourseStatus


# ── Lesson schemas ────────────────────────────────────────────────────────────

class LessonCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = ""
    position: Optional[int] = None  # auto-assigned if omitted


class LessonUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = None


class LessonReorder(BaseModel):
    position: int = Field(..., ge=1)


class LessonOut(BaseModel):
    id: uuid.UUID
    course_id: uuid.UUID
    title: str
    content: str
    position: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Course schemas ────────────────────────────────────────────────────────────

class CourseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = ""
    category: str = Field(..., min_length=1, max_length=100)


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    category: Optional[str] = Field(None, min_length=1, max_length=100)

    @model_validator(mode="after")
    def at_least_one_field(self) -> "CourseUpdate":
        if self.title is None and self.description is None and self.category is None:
            raise ValueError("Provide at least one field to update")
        return self


class CourseStatusUpdate(BaseModel):
    status: CourseStatus


class CourseOut(BaseModel):
    """Full course detail — used by instructor manage/edit views."""
    id: uuid.UUID
    instructor_id: uuid.UUID
    title: str
    description: str
    category: str
    status: CourseStatus
    created_at: datetime
    updated_at: datetime
    # Computed counts attached by service layer
    lesson_count: int = 0
    enrolled_count: int = 0
    completion_count: int = 0

    model_config = {"from_attributes": True}


class CourseListItem(BaseModel):
    """Compact course summary — used in discover / my-courses lists."""
    id: uuid.UUID
    instructor_id: uuid.UUID
    instructor_name: str         # full_name of instructor
    title: str
    description: str
    category: str
    status: CourseStatus
    created_at: datetime
    updated_at: datetime
    lesson_count: int = 0
    enrolled_count: int = 0      # for discover page ("48 enrolled")
    # Learner-specific fields (None when caller is instructor or not enrolled)
    progress: Optional[str] = None          # not_started / in_progress / completed
    lessons_done: int = 0                   # for progress bar numerator
    last_activity_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PaginatedCourses(BaseModel):
    items: list[CourseListItem]
    total: int
    page: int
    page_size: int
    total_pages: int