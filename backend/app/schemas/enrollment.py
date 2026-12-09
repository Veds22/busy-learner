"""
Pydantic schemas for enrollments, bulk-enroll, and progress.
Matches models/enrollment.py exactly:
  - learner_id       (not user_id)
  - progress         (not progress_status)
  - alert_dismissed  (bool, not timestamp)
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator

from app.models.enrollment import ProgressStatus


# ──────────────────────────────────────────────────────────────────────────────
# Enrollment
# ──────────────────────────────────────────────────────────────────────────────

class EnrollRequest(BaseModel):
    course_id: UUID
    # None = enroll the caller (self-enroll); email = instructor enrolls someone
    learner_email: Optional[EmailStr] = None


class EnrollmentOut(BaseModel):
    id: UUID
    course_id: UUID
    learner_id: UUID
    progress: ProgressStatus
    alert_dismissed: bool
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    last_activity_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class CourseLearnerOut(BaseModel):
    id: UUID
    learner_id: UUID
    learner_name: str
    learner_email: EmailStr
    progress: ProgressStatus
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    last_activity_at: Optional[datetime] = None


# ──────────────────────────────────────────────────────────────────────────────
# Bulk enroll
# ──────────────────────────────────────────────────────────────────────────────

class BulkEnrollRequest(BaseModel):
    course_id: UUID
    emails: list[EmailStr]

    @field_validator("emails")
    @classmethod
    def max_500(cls, v: list) -> list:
        if len(v) > 500:
            raise ValueError("Cannot bulk-enroll more than 500 addresses at once.")
        return v


class BulkEnrollResult(BaseModel):
    email: str
    status: str   # "newly_enrolled" | "already_enrolled" | "unknown"
    enrollment_id: Optional[UUID] = None


class BulkEnrollResponse(BaseModel):
    course_id: UUID
    total: int
    newly_enrolled: int
    already_enrolled: int
    unknown: int
    results: list[BulkEnrollResult]


# ──────────────────────────────────────────────────────────────────────────────
# Progress
# ──────────────────────────────────────────────────────────────────────────────

class LessonCompletionOut(BaseModel):
    lesson_id: UUID
    completed_at: datetime

    model_config = {"from_attributes": True}


class MarkLessonCompleteRequest(BaseModel):
    lesson_id: UUID


class CourseProgressOut(BaseModel):
    enrollment: EnrollmentOut
    total_lessons: int
    completed_lessons: int
    completion_percent: float
    completions: list[LessonCompletionOut]