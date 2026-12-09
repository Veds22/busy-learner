"""
Discussion router — /api/courses/{course_id}/discussions
Additional Feature A.

Thread endpoints:
  GET    /api/courses/{id}/discussions/            → list threads
  POST   /api/courses/{id}/discussions/            → create thread
  GET    /api/courses/{id}/discussions/{thread_id} → get thread + posts
  DELETE /api/courses/{id}/discussions/{thread_id} → delete thread

Post endpoints:
  POST   /api/courses/{id}/discussions/{thread_id}/posts              → create post
  DELETE /api/courses/{id}/discussions/{thread_id}/posts/{post_id}    → soft/hard delete post
"""
from __future__ import annotations

import uuid
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user
from app.dependencies.db import get_db
from app.models.user import User, UserRole
from app.schemas.discussion import PostCreate, PostOut, ThreadCreate, ThreadOut
from app.services import discussion_service

router = APIRouter(
    prefix="/api/courses/{course_id}/discussions",
    tags=["discussions"],
)

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


# ──────────────────────────────────────────────────────────────────────────────
# Threads
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/", response_model=list[ThreadOut])
async def list_threads(
    course_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
    lesson_id: Optional[uuid.UUID] = Query(None, description="Filter to a specific lesson"),
) -> list[ThreadOut]:
    try:
        threads = await discussion_service.list_threads(
            db,
            course_id=course_id,
            lesson_id=lesson_id,
            actor_id=current_user.id,
            actor_role=current_user.role,
        )
    except ValueError as exc:
        raise HTTPException(403, str(exc))
    return [ThreadOut.model_validate(t) for t in threads]


@router.post("/", response_model=ThreadOut, status_code=201)
async def create_thread(
    course_id: uuid.UUID,
    body: ThreadCreate,
    db: DbDep,
    current_user: CurrentUser,
) -> ThreadOut:
    try:
        thread = await discussion_service.create_thread(
            db,
            course_id=course_id,
            lesson_id=body.lesson_id,
            created_by=current_user.id,
            title=body.title,
            actor_role=current_user.role,
        )
    except ValueError as exc:
        raise HTTPException(403, str(exc))
    return ThreadOut.model_validate(thread)


@router.get("/{thread_id}")
async def get_thread(
    course_id: uuid.UUID,
    thread_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> dict:
    """Returns thread metadata + its posts."""
    try:
        thread = await discussion_service.get_thread(
            db,
            thread_id=thread_id,
            actor_id=current_user.id,
            actor_role=current_user.role,
        )
        # Instructors can see soft-deleted content
        include_deleted = current_user.role == UserRole.instructor
        posts = await discussion_service.list_posts(
            db,
            thread_id=thread_id,
            actor_id=current_user.id,
            actor_role=current_user.role,
            include_deleted=include_deleted,
        )
    except ValueError as exc:
        raise HTTPException(403, str(exc))

    return {
        "id": str(thread.id),
        "course_id": str(thread.course_id),
        "lesson_id": str(thread.lesson_id) if thread.lesson_id else None,
        "created_by": str(thread.created_by),
        "title": thread.title,
        "created_at": thread.created_at.isoformat(),
        "posts": posts,
    }


@router.delete(
    "/{thread_id}",
    status_code=204,
    response_model=None,
    response_class=Response,
)
async def delete_thread(
    course_id: uuid.UUID,
    thread_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> None:
    try:
        await discussion_service.delete_thread(
            db,
            thread_id=thread_id,
            actor_id=current_user.id,
            actor_role=current_user.role,
        )
    except ValueError as exc:
        raise HTTPException(403, str(exc))


# ──────────────────────────────────────────────────────────────────────────────
# Posts
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{thread_id}/posts", response_model=PostOut, status_code=201)
async def create_post(
    course_id: uuid.UUID,
    thread_id: uuid.UUID,
    body: PostCreate,
    db: DbDep,
    current_user: CurrentUser,
) -> PostOut:
    try:
        post = await discussion_service.create_post(
            db,
            thread_id=thread_id,
            author_id=current_user.id,
            content=body.content,
            parent_post_id=body.parent_post_id,
            actor_role=current_user.role,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))

    # Build PostOut manually since service returns ORM obj without author_name
    return PostOut(
        id=post.id,
        thread_id=post.thread_id,
        author_id=post.author_id,
        author_name=current_user.full_name,
        content=post.content,
        parent_post_id=post.parent_post_id,
        is_deleted=post.is_deleted,
        deleted_at=post.deleted_at,
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


@router.delete(
    "/{thread_id}/posts/{post_id}",
    status_code=204,
    response_model=None,
    response_class=Response,
)
async def delete_post(
    course_id: uuid.UUID,
    thread_id: uuid.UUID,
    post_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> None:
    """
    Learners: soft-delete their own posts (sets deleted_at).
    Instructors: hard-delete any post in their course.
    """
    try:
        if current_user.role == UserRole.instructor:
            await discussion_service.hard_delete_post(
                db,
                post_id=post_id,
                instructor_id=current_user.id,
            )
        else:
            await discussion_service.soft_delete_post(
                db,
                post_id=post_id,
                actor_id=current_user.id,
                actor_role=current_user.role,
            )
    except ValueError as exc:
        raise HTTPException(403, str(exc))