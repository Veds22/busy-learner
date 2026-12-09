"""
Lesson CRUD + reorder router — /api/courses/{course_id}/lessons
Instructor-only for mutations; GET is open.
"""
from __future__ import annotations

import uuid
from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User
from app.schemas.lesson import (
    LessonCreate,
    LessonOut,
    LessonResourceOut,
    LessonResourceLinkCreate,
    LessonReorderRequest,
    LessonUpdate,
)
from app.services import lesson_service

router = APIRouter(prefix="/api/courses/{course_id}/lessons", tags=["lessons"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]

_MAX_RESOURCE_SIZE = 20 * 1024 * 1024
_RESOURCE_TYPES = {
    ".csv": "text/csv",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".gif": "image/gif",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".md": "text/markdown",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain",
    ".webp": "image/webp",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".zip": "application/zip",
}


@router.get("/", response_model=list[LessonOut])
async def list_lessons(
    course_id: uuid.UUID,
    db: DbDep,
) -> list[LessonOut]:
    lessons = await lesson_service.get_lessons(db, course_id)
    return [LessonOut.model_validate(l) for l in lessons]


@router.get("/{lesson_id}/bookmark")
async def get_lesson_bookmark(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> dict[str, bool]:
    try:
        saved = await lesson_service.get_lesson_bookmark(
            db,
            user_id=current_user.id,
            course_id=course_id,
            lesson_id=lesson_id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return {"saved": saved}


@router.put("/{lesson_id}/bookmark")
async def save_lesson_bookmark(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> dict[str, bool]:
    try:
        saved = await lesson_service.save_lesson_bookmark(
            db,
            user_id=current_user.id,
            course_id=course_id,
            lesson_id=lesson_id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return {"saved": saved}


@router.delete("/{lesson_id}/bookmark")
async def remove_lesson_bookmark(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> dict[str, bool]:
    try:
        saved = await lesson_service.remove_lesson_bookmark(
            db,
            user_id=current_user.id,
            course_id=course_id,
            lesson_id=lesson_id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return {"saved": saved}


@router.get("/{lesson_id}/resources", response_model=list[LessonResourceOut])
async def list_lesson_resources(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
) -> list[LessonResourceOut]:
    try:
        resources = await lesson_service.get_lesson_resources(
            db, course_id=course_id, lesson_id=lesson_id
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return [LessonResourceOut.model_validate(resource) for resource in resources]


@router.post(
    "/{lesson_id}/resources",
    response_model=LessonResourceOut,
    status_code=201,
    dependencies=[Depends(require_instructor)],
)
async def upload_lesson_resource(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
    file: Annotated[UploadFile, File()],
) -> LessonResourceOut:
    file_name = (file.filename or "").replace("\\", "/").rsplit("/", 1)[-1].strip()
    extension = "." + file_name.rsplit(".", 1)[-1].lower() if "." in file_name else ""
    content_type = _RESOURCE_TYPES.get(extension)
    if not file_name or content_type is None:
        raise HTTPException(
            415,
            "Unsupported file type. Upload PDF, Office, text, CSV, ZIP, or image files.",
        )

    file_data = bytearray()
    while True:
        chunk = await file.read(64 * 1024)
        if not chunk:
            break
        if len(file_data) + len(chunk) > _MAX_RESOURCE_SIZE:
            raise HTTPException(413, "Resource files must be 20 MB or smaller.")
        file_data.extend(chunk)
    if not file_data:
        raise HTTPException(400, "Empty resource files cannot be uploaded.")

    try:
        resource = await lesson_service.create_lesson_resource(
            db,
            course_id=course_id,
            lesson_id=lesson_id,
            instructor_id=current_user.id,
            file_name=file_name[:255],
            content_type=content_type,
            data=bytes(file_data),
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return LessonResourceOut(
        id=resource.id,
        lesson_id=resource.lesson_id,
        kind="file",
        title=resource.file_name,
        file_name=resource.file_name,
        content_type=resource.content_type,
        size_bytes=resource.size_bytes,
        created_at=resource.created_at,
    )


@router.post(
    "/{lesson_id}/resources/links",
    response_model=LessonResourceOut,
    status_code=201,
    dependencies=[Depends(require_instructor)],
)
async def create_lesson_resource_link(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    body: LessonResourceLinkCreate,
    db: DbDep,
    current_user: CurrentUser,
) -> LessonResourceOut:
    try:
        resource = await lesson_service.create_lesson_external_resource(
            db,
            course_id=course_id,
            lesson_id=lesson_id,
            instructor_id=current_user.id,
            title=body.title,
            url=str(body.url),
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return LessonResourceOut(
        id=resource.id,
        lesson_id=resource.lesson_id,
        kind="link",
        title=resource.title,
        url=resource.url,
        created_at=resource.created_at,
    )


@router.get("/{lesson_id}/resources/{resource_id}")
async def download_lesson_resource(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    resource_id: uuid.UUID,
    db: DbDep,
    inline: bool = Query(False),
) -> Response:
    resource = await lesson_service.get_lesson_resource(
        db,
        course_id=course_id,
        lesson_id=lesson_id,
        resource_id=resource_id,
    )
    if resource is None:
        raise HTTPException(404, "Resource not found.")
    return Response(
        content=resource.data,
        media_type=resource.content_type,
        headers={
            "Content-Disposition": (
                f"{'inline' if inline else 'attachment'}; "
                f"filename*=UTF-8''{quote(resource.file_name, safe='')}"
            ),
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.delete(
    "/{lesson_id}/resources/{resource_id}",
    status_code=204,
    response_model=None,
    response_class=Response,
    dependencies=[Depends(require_instructor)],
)
async def delete_lesson_resource(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    resource_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> None:
    try:
        await lesson_service.delete_lesson_resource(
            db,
            course_id=course_id,
            lesson_id=lesson_id,
            resource_id=resource_id,
            instructor_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))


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