"""
Discussion service — Additional Feature A.
Supports discussion_threads + discussion_posts tables (models/discussion.py).

Moderation rules:
  - Instructor: hard-delete any post or thread in their course
  - Learner: soft-delete (sets deleted_at) their own posts only
  - Soft-deleted posts show as "[deleted]" to other users
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity_log import LogEventType
from app.models.course import Course
from app.models.discussion import DiscussionPost, DiscussionThread
from app.models.enrollment import Enrollment
from app.models.user import User, UserRole
from app.services.log_service import append_log


# ──────────────────────────────────────────────────────────────────────────────
# Threads
# ──────────────────────────────────────────────────────────────────────────────

async def create_thread(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID | None,
    created_by: uuid.UUID,
    title: str,
    actor_role: UserRole,
) -> DiscussionThread:
    """
    Any enrolled learner or the course instructor can create a thread.
    """
    await _assert_course_access(db, course_id, created_by, actor_role)

    thread = DiscussionThread(
        course_id=course_id,
        lesson_id=lesson_id,
        created_by=created_by,
        title=title,
    )
    db.add(thread)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.thread_created,
        description=f"Discussion thread '{title}' created in course {course_id}",
        actor_id=created_by,
        course_id=course_id,
        metadata={"thread_id": str(thread.id), "lesson_id": str(lesson_id) if lesson_id else None},
    )
    await db.commit()
    await db.refresh(thread)
    return thread


async def list_threads(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    lesson_id: uuid.UUID | None = None,
    actor_id: uuid.UUID,
    actor_role: UserRole,
) -> list[DiscussionThread]:
    await _assert_course_access(db, course_id, actor_id, actor_role)

    stmt = select(DiscussionThread).where(DiscussionThread.course_id == course_id)
    if lesson_id is not None:
        stmt = stmt.where(DiscussionThread.lesson_id == lesson_id)
    stmt = stmt.order_by(DiscussionThread.created_at.desc())

    result = await db.execute(stmt)
    return list(result.scalars())


async def get_thread(
    db: AsyncSession,
    thread_id: uuid.UUID,
    actor_id: uuid.UUID,
    actor_role: UserRole,
) -> DiscussionThread:
    result = await db.execute(
        select(DiscussionThread).where(DiscussionThread.id == thread_id)
    )
    thread = result.scalar_one_or_none()
    if not thread:
        raise ValueError("Thread not found.")
    await _assert_course_access(db, thread.course_id, actor_id, actor_role)
    return thread


async def delete_thread(
    db: AsyncSession,
    *,
    thread_id: uuid.UUID,
    actor_id: uuid.UUID,
    actor_role: UserRole,
) -> None:
    """Hard-delete — instructor only (or thread creator)."""
    result = await db.execute(
        select(DiscussionThread).where(DiscussionThread.id == thread_id)
    )
    thread = result.scalar_one_or_none()
    if not thread:
        raise ValueError("Thread not found.")

    if actor_role == UserRole.instructor:
        if thread.created_by == actor_id:
            await _assert_course_access(db, thread.course_id, actor_id, actor_role)
        else:
            await _assert_instructor_owns_course(db, thread.course_id, actor_id)
    elif thread.created_by != actor_id:
        raise ValueError("Access denied — only the thread creator or instructor can delete.")

    await db.delete(thread)
    await db.commit()


# ──────────────────────────────────────────────────────────────────────────────
# Posts
# ──────────────────────────────────────────────────────────────────────────────

async def create_post(
    db: AsyncSession,
    *,
    thread_id: uuid.UUID,
    author_id: uuid.UUID,
    content: str,
    parent_post_id: uuid.UUID | None,
    actor_role: UserRole,
) -> DiscussionPost:
    thread = await _get_thread_or_raise(db, thread_id)
    await _assert_course_access(db, thread.course_id, author_id, actor_role)

    # Validate parent post belongs to the same thread
    if parent_post_id:
        parent_result = await db.execute(
            select(DiscussionPost).where(
                DiscussionPost.id == parent_post_id,
                DiscussionPost.thread_id == thread_id,
            )
        )
        if not parent_result.scalar_one_or_none():
            raise ValueError("Parent post not found in this thread.")

    post = DiscussionPost(
        thread_id=thread_id,
        author_id=author_id,
        content=content,
        parent_post_id=parent_post_id,
    )
    db.add(post)
    await db.flush()

    await append_log(
        db,
        event_type=LogEventType.post_created,
        description=f"Post created in thread {thread_id}",
        actor_id=author_id,
        course_id=thread.course_id,
        metadata={"post_id": str(post.id), "thread_id": str(thread_id)},
    )
    await db.commit()
    await db.refresh(post)
    return post


async def list_posts(
    db: AsyncSession,
    *,
    thread_id: uuid.UUID,
    actor_id: uuid.UUID,
    actor_role: UserRole,
    include_deleted: bool = False,
) -> list[dict]:
    """
    Returns posts for a thread. Soft-deleted posts show as [deleted] unless
    include_deleted=True (instructor view).
    """
    thread = await _get_thread_or_raise(db, thread_id)
    await _assert_course_access(db, thread.course_id, actor_id, actor_role)

    result = await db.execute(
        select(DiscussionPost, User.full_name.label("author_name"))
        .join(User, DiscussionPost.author_id == User.id)
        .where(DiscussionPost.thread_id == thread_id)
        .order_by(DiscussionPost.created_at.asc())
    )
    rows = result.all()

    posts = []
    for post, author_name in rows:
        is_deleted = post.deleted_at is not None
        posts.append({
            "id": str(post.id),
            "thread_id": str(post.thread_id),
            "author_id": str(post.author_id),
            "author_name": author_name if not is_deleted else "[deleted]",
            "content": post.content if (not is_deleted or include_deleted) else "[deleted]",
            "parent_post_id": str(post.parent_post_id) if post.parent_post_id else None,
            "is_deleted": is_deleted,
            "deleted_at": post.deleted_at.isoformat() if post.deleted_at else None,
            "created_at": post.created_at.isoformat(),
            "updated_at": post.updated_at.isoformat(),
        })
    return posts


async def soft_delete_post(
    db: AsyncSession,
    *,
    post_id: uuid.UUID,
    actor_id: uuid.UUID,
    actor_role: UserRole,
) -> DiscussionPost:
    """A discussion participant soft-deletes their own post."""
    post = await _get_post_or_raise(db, post_id)
    if post.author_id != actor_id:
        raise ValueError("You can only delete your own posts.")
    if post.deleted_at is not None:
        raise ValueError("Post is already deleted.")

    post.deleted_at = datetime.now(timezone.utc)
    thread = await _get_thread_or_raise(db, post.thread_id)

    await append_log(
        db,
        event_type=LogEventType.post_deleted,
        description=f"Post {post_id} soft-deleted by author",
        actor_id=actor_id,
        course_id=thread.course_id,
        metadata={"post_id": str(post_id)},
    )
    await db.commit()
    await db.refresh(post)
    return post


async def delete_post(
    db: AsyncSession,
    *,
    post_id: uuid.UUID,
    actor_id: uuid.UUID,
    actor_role: UserRole,
) -> None:
    post = await _get_post_or_raise(db, post_id)
    thread = await _get_thread_or_raise(db, post.thread_id)

    if actor_role == UserRole.instructor:
        course_result = await db.execute(
            select(Course).where(Course.id == thread.course_id)
        )
        course = course_result.scalar_one_or_none()
        if course and course.instructor_id == actor_id:
            await hard_delete_post(db, post_id=post_id, instructor_id=actor_id)
            return

    await soft_delete_post(
        db,
        post_id=post_id,
        actor_id=actor_id,
        actor_role=actor_role,
    )


async def hard_delete_post(
    db: AsyncSession,
    *,
    post_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    """Instructor hard-deletes any post in their course."""
    post = await _get_post_or_raise(db, post_id)
    thread = await _get_thread_or_raise(db, post.thread_id)
    await _assert_instructor_owns_course(db, thread.course_id, instructor_id)

    await append_log(
        db,
        event_type=LogEventType.post_deleted,
        description=f"Post {post_id} hard-deleted by instructor",
        actor_id=instructor_id,
        course_id=thread.course_id,
        metadata={"post_id": str(post_id)},
    )
    await db.delete(post)
    await db.commit()


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

async def _assert_course_access(
    db: AsyncSession,
    course_id: uuid.UUID,
    user_id: uuid.UUID,
    role: UserRole,
) -> None:
    """
    Course owners and enrolled participants may access discussions.
    """
    if role == UserRole.instructor:
        course_result = await db.execute(
            select(Course).where(Course.id == course_id)
        )
        course = course_result.scalar_one_or_none()
        if course is None:
            raise ValueError("Course not found.")
        if course.instructor_id == user_id:
            return

    enroll_result = await db.execute(
        select(Enrollment).where(
            Enrollment.course_id == course_id,
            Enrollment.learner_id == user_id,
        )
    )
    if not enroll_result.scalar_one_or_none():
        raise ValueError("You must be enrolled in this course to participate in discussions.")


async def is_course_owner(
    db: AsyncSession,
    *,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> bool:
    result = await db.execute(
        select(Course).where(
            Course.id == course_id,
            Course.instructor_id == instructor_id,
        )
    )
    return result.scalar_one_or_none() is not None


async def _assert_instructor_owns_course(
    db: AsyncSession,
    course_id: uuid.UUID,
    instructor_id: uuid.UUID,
) -> None:
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()
    if not course:
        raise ValueError("Course not found.")
    if course.instructor_id != instructor_id:
        raise ValueError("Access denied — you do not own this course.")


async def _get_thread_or_raise(
    db: AsyncSession, thread_id: uuid.UUID
) -> DiscussionThread:
    result = await db.execute(
        select(DiscussionThread).where(DiscussionThread.id == thread_id)
    )
    thread = result.scalar_one_or_none()
    if not thread:
        raise ValueError("Thread not found.")
    return thread


async def _get_post_or_raise(
    db: AsyncSession, post_id: uuid.UUID
) -> DiscussionPost:
    result = await db.execute(
        select(DiscussionPost).where(DiscussionPost.id == post_id)
    )
    post = result.scalar_one_or_none()
    if not post:
        raise ValueError("Post not found.")
    return post