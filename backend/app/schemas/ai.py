"""
Pydantic schemas for the AI Q&A endpoint.
"""
from __future__ import annotations

from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, field_validator


class AskRequest(BaseModel):
    mode: Literal["recommend", "lesson_qa"]
    question: str
    course_id: Optional[UUID] = None   # informational; not used server-side yet
    lesson_id: Optional[UUID] = None   # required when mode == "lesson_qa"

    @field_validator("question")
    @classmethod
    def question_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Question cannot be empty.")
        if len(v) > 2000:
            raise ValueError("Question must be under 2000 characters.")
        return v.strip()