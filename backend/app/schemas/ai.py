"""
Pydantic schemas for the AI Q&A endpoint.
"""
from __future__ import annotations

from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class AIConversationMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)


class AskRequest(BaseModel):
    mode: Literal["recommend", "lesson_qa"]
    question: str
    course_id: Optional[UUID] = None   # informational; not used server-side yet
    lesson_id: Optional[UUID] = None   # required when mode == "lesson_qa"
    history: list[AIConversationMessage] = Field(default_factory=list, max_length=20)

    @field_validator("question")
    @classmethod
    def question_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Question cannot be empty.")
        if len(v) > 2000:
            raise ValueError("Question must be under 2000 characters.")
        return v.strip()