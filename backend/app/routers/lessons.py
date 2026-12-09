"""
Lesson CRUD + reorder router — /api/courses/{course_id}/lessons
Instructor-only for mutations; GET is open.
"""
from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User
from app.schemas.lesson import LessonCreate, LessonOut, LessonReorderRequest, LessonUpdate
from app.services import lesson_service

router = APIRouter(prefix="/api/courses/{course_id}/lessons", tags=["lessons"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


@router.get("/", response_model=list[LessonOut])
async def list_lessons(
    course_id: uuid.UUID,
    db: DbDep,
) -> list[LessonOut]:
    lessons = await lesson_service.get_lessons(db, course_id)
    return [LessonOut.model_validate(l) for l in lessons]


@router.post(
    "/",
    response_model=LessonOut,
    status_code=201,
    dependencies=[Depends(require_instructor)],
)
async def create_lesson(
    course_id: uuid.UUID,
    body: LessonCreate,
    db: DbDep,
    current_user: CurrentUser,
) -> LessonOut:
    try:
        lesson = await lesson_service.create_lesson(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
            title=body.title,
            content=body.content,
            position=body.position,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return LessonOut.model_validate(lesson)


@router.get("/{lesson_id}", response_model=LessonOut)
async def get_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
) -> LessonOut:
    lesson = await lesson_service.get_lesson(db, lesson_id, course_id)
    if not lesson:
        raise HTTPException(404, "Lesson not found.")
    return LessonOut.model_validate(lesson)


@router.patch(
    "/{lesson_id}",
    response_model=LessonOut,
    dependencies=[Depends(require_instructor)],
)
async def update_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    body: LessonUpdate,
    db: DbDep,
    current_user: CurrentUser,
) -> LessonOut:
    try:
        lesson = await lesson_service.update_lesson(
            db,
            lesson_id=lesson_id,
            course_id=course_id,
            instructor_id=current_user.id,
            title=body.title,
            content=body.content,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return LessonOut.model_validate(lesson)


@router.delete(
    "/{lesson_id}",
    status_code=204,
    response_model=None,
    response_class=Response,
    dependencies=[Depends(require_instructor)],
)
async def delete_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> None:
    try:
        await lesson_service.delete_lesson(
            db,
            lesson_id=lesson_id,
            course_id=course_id,
            instructor_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))


@router.put(
    "/reorder",
    response_model=list[LessonOut],
    dependencies=[Depends(require_instructor)],
)
async def reorder_lessons(
    course_id: uuid.UUID,
    body: LessonReorderRequest,
    db: DbDep,
    current_user: CurrentUser,
) -> list[LessonOut]:
    try:
        lessons = await lesson_service.reorder_lessons(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
            lesson_ids=body.lesson_ids,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return [LessonOut.model_validate(l) for l in lessons]