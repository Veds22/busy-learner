"""Course and Lesson routes.

Courses
  POST   /api/courses                          instructor — create
  GET    /api/courses                          any auth — list/discover (paginated)
  GET    /api/courses/{id}                     any auth — detail
  PATCH  /api/courses/{id}                     instructor (owner) — update title/desc/category
  PATCH  /api/courses/{id}/status              instructor (owner) — state machine
  DELETE /api/courses/{id}                     instructor (owner) — delete (draft/archived only)

Lessons  (all instructor-owner only except GET)
  POST   /api/courses/{id}/lessons             instructor
  GET    /api/courses/{id}/lessons             any auth
  PATCH  /api/courses/{id}/lessons/{lid}       instructor
  PATCH  /api/courses/{id}/lessons/{lid}/reorder   instructor
  DELETE /api/courses/{id}/lessons/{lid}       instructor
"""

import uuid
from typing import Literal, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.course import CourseStatus
from app.models.user import User
from app.schemas.course import (
    CourseCreate,
    CourseListItem,
    CourseOut,
    CourseStatusUpdate,
    CourseUpdate,
    LessonCreate,
    LessonOut,
    LessonReorder,
    LessonUpdate,
    PaginatedCourses,
)
from app.services import course_service

router = APIRouter(prefix="/api/courses", tags=["courses"])


# ── Courses ───────────────────────────────────────────────────────────────────

@router.post("", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
async def create_course(
    data: CourseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.create_course(db, instructor=current_user, data=data)


@router.get("", response_model=PaginatedCourses)
async def list_courses(
    # filters
    status: Optional[CourseStatus] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    category: Optional[str] = Query(None, max_length=100),
    # sort
    sort: Literal["newest", "oldest", "title", "popular"] = Query("newest"),
    # pagination
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=50),
    # scope
    mine: bool = Query(False, description="Instructor: return only my courses"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await course_service.list_courses(
        db,
        viewer=current_user,
        status_filter=status,
        search=search,
        category=category,
        sort=sort,
        page=page,
        page_size=page_size,
        instructor_only=mine,
    )


@router.get("/{course_id}", response_model=CourseOut)
async def get_course(
    course_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await course_service.get_course_detail(db, course_id)


@router.patch("/{course_id}", response_model=CourseOut)
async def update_course(
    course_id: uuid.UUID,
    data: CourseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.update_course(
        db, course_id, data, instructor=current_user
    )


@router.patch("/{course_id}/status", response_model=CourseOut)
async def change_status(
    course_id: uuid.UUID,
    data: CourseStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.change_course_status(
        db, course_id, data.status, instructor=current_user
    )


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    await course_service.delete_course(db, course_id, instructor=current_user)


# ── Lessons ───────────────────────────────────────────────────────────────────

@router.post(
    "/{course_id}/lessons",
    response_model=LessonOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_lesson(
    course_id: uuid.UUID,
    data: LessonCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.create_lesson(
        db, course_id, data, instructor=current_user
    )


@router.get("/{course_id}/lessons", response_model=list[LessonOut])
async def list_lessons(
    course_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await course_service.list_lessons(db, course_id)


@router.patch("/{course_id}/lessons/{lesson_id}", response_model=LessonOut)
async def update_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    data: LessonUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.update_lesson(
        db, course_id, lesson_id, data, instructor=current_user
    )


@router.patch(
    "/{course_id}/lessons/{lesson_id}/reorder", response_model=list[LessonOut]
)
async def reorder_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    data: LessonReorder,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    return await course_service.reorder_lesson(
        db, course_id, lesson_id, data.position, instructor=current_user
    )


@router.delete(
    "/{course_id}/lessons/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_instructor),
):
    await course_service.delete_lesson(
        db, course_id, lesson_id, instructor=current_user
    )