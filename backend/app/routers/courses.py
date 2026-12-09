"""
Course CRUD router — /api/courses
Instructor-only for mutations; GET is open (actual filtering in discovery router).
"""
from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User
from app.schemas.course import CourseCreate, CourseOut, CourseStatusUpdate, CourseUpdate
from app.services import course_service

router = APIRouter(prefix="/api/courses", tags=["courses"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


# ──────────────────────────────────────────────────────────────────────────────
# Create
# ──────────────────────────────────────────────────────────────────────────────

@router.post(
    "/",
    response_model=CourseOut,
    status_code=201,
    dependencies=[Depends(require_instructor)],
)
async def create_course(
    body: CourseCreate,
    db: DbDep,
    current_user: CurrentUser,
) -> CourseOut:
    course = await course_service.create_course(
        db,
        title=body.title,
        description=body.description,
        category=body.category,
        instructor_id=current_user.id,
    )
    return CourseOut.model_validate(course)


# ──────────────────────────────────────────────────────────────────────────────
# Read one
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/{course_id}", response_model=CourseOut)
async def get_course(
    course_id: uuid.UUID,
    db: DbDep,
) -> CourseOut:
    course = await course_service.get_course(db, course_id)
    if not course:
        raise HTTPException(404, "Course not found.")
    return CourseOut.model_validate(course)


# ──────────────────────────────────────────────────────────────────────────────
# Update metadata
# ──────────────────────────────────────────────────────────────────────────────

@router.patch(
    "/{course_id}",
    response_model=CourseOut,
    dependencies=[Depends(require_instructor)],
)
async def update_course(
    course_id: uuid.UUID,
    body: CourseUpdate,
    db: DbDep,
    current_user: CurrentUser,
) -> CourseOut:
    try:
        course = await course_service.update_course(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
            title=body.title,
            description=body.description,
            category=body.category,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return CourseOut.model_validate(course)


# ──────────────────────────────────────────────────────────────────────────────
# Status transition (publish / archive / restore to draft)
# ──────────────────────────────────────────────────────────────────────────────

@router.patch(
    "/{course_id}/status",
    response_model=CourseOut,
    dependencies=[Depends(require_instructor)],
)
async def update_status(
    course_id: uuid.UUID,
    body: CourseStatusUpdate,
    db: DbDep,
    current_user: CurrentUser,
) -> CourseOut:
    try:
        course = await course_service.transition_course_status(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
            new_status=body.status,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return CourseOut.model_validate(course)


# ──────────────────────────────────────────────────────────────────────────────
# Delete (draft only)
# ──────────────────────────────────────────────────────────────────────────────

@router.delete(
    "/{course_id}",
    status_code=204,
    response_model=None,
    response_class=Response,
    dependencies=[Depends(require_instructor)],
)
async def delete_course(
    course_id: uuid.UUID,
    db: DbDep,  
    current_user: CurrentUser,
) -> None:
    try:
        await course_service.delete_course(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))