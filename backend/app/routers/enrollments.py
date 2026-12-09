"""
Enrollment router — /api/enrollments

Uses:
  - dependencies/auth.py  → get_current_user, require_instructor, require_learner
  - dependencies/db.py    → get_db
  - services/enrollment_service.py
  - services/csv_service.py
"""
from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import get_current_user, require_instructor
from app.dependencies.db import get_db
from app.models.user import User, UserRole
from app.schemas.enrollment import (
    BulkEnrollRequest,
    BulkEnrollResponse,
    BulkEnrollResult,
    CourseLearnerOut,
    CourseProgressOut,
    EnrollmentOut,
    EnrollRequest,
    MarkLessonCompleteRequest,
)
from app.services import csv_service, enrollment_service

router = APIRouter(prefix="/api/enrollments", tags=["enrollments"])

DbDep = Annotated[AsyncSession, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


# ──────────────────────────────────────────────────────────────────────────────
# Enroll (self or instructor-initiated)
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/", response_model=EnrollmentOut, status_code=201)
async def enroll(
    body: EnrollRequest,
    db: DbDep,
    current_user: CurrentUser,
) -> EnrollmentOut:
    if current_user.role == UserRole.learner:
        if body.learner_email and body.learner_email != current_user.email:
            raise HTTPException(403, "Learners can only enroll themselves.")
        learner_id = current_user.id
    else:
        if body.learner_email:
            result = await db.execute(
                select(User).where(User.email == body.learner_email)
            )
            target = result.scalar_one_or_none()
            if not target:
                raise HTTPException(404, f"No user with email {body.learner_email}.")
            learner_id = target.id
        else:
            learner_id = current_user.id

    try:
        enrollment = await enrollment_service.enroll_learner(
            db,
            course_id=body.course_id,
            learner_id=learner_id,
            actor_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))

    return EnrollmentOut.model_validate(enrollment)


# ──────────────────────────────────────────────────────────────────────────────
# My enrollments
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/me", response_model=list[EnrollmentOut])
async def my_enrollments(db: DbDep, current_user: CurrentUser) -> list[EnrollmentOut]:
    enrollments = await enrollment_service.get_my_enrollments(
        db, learner_id=current_user.id
    )
    return [EnrollmentOut.model_validate(e) for e in enrollments]


@router.get(
    "/course/{course_id}/learners",
    response_model=list[CourseLearnerOut],
    dependencies=[Depends(require_instructor)],
)
async def list_course_learners(
    course_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
    q: str | None = Query(None, description="Filter enrolled learners by email"),
) -> list[CourseLearnerOut]:
    try:
        learners = await enrollment_service.list_course_enrollments(
            db,
            course_id=course_id,
            instructor_id=current_user.id,
            email_query=q,
        )
    except PermissionError as exc:
        raise HTTPException(403, str(exc))
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return [CourseLearnerOut(**learner) for learner in learners]


@router.delete(
    "/course/{course_id}/learners/{enrollment_id}",
    status_code=204,
    response_model=None,
    dependencies=[Depends(require_instructor)],
)
async def remove_course_learner(
    course_id: uuid.UUID,
    enrollment_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> None:
    try:
        await enrollment_service.remove_course_enrollment(
            db,
            course_id=course_id,
            enrollment_id=enrollment_id,
            instructor_id=current_user.id,
        )
    except PermissionError as exc:
        raise HTTPException(403, str(exc))
    except ValueError as exc:
        raise HTTPException(404, str(exc))


# ──────────────────────────────────────────────────────────────────────────────
# Bulk enroll (instructor only)
# ──────────────────────────────────────────────────────────────────────────────

@router.post(
    "/bulk",
    response_model=BulkEnrollResponse,
    dependencies=[Depends(require_instructor)],
)
async def bulk_enroll(
    body: BulkEnrollRequest,
    db: DbDep,
    current_user: CurrentUser,
) -> BulkEnrollResponse:
    try:
        results = await enrollment_service.bulk_enroll(
            db,
            course_id=body.course_id,
            emails=[str(e) for e in body.emails],
            actor_id=current_user.id,
            instructor_id=current_user.id,
        )
    except PermissionError as exc:
        raise HTTPException(403, str(exc))
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return BulkEnrollResponse(
        course_id=body.course_id,
        total=len(results),
        newly_enrolled=sum(1 for r in results if r["status"] == "newly_enrolled"),
        already_enrolled=sum(1 for r in results if r["status"] == "already_enrolled"),
        unknown=sum(1 for r in results if r["status"] == "unknown"),
        results=[BulkEnrollResult(**r) for r in results],
    )


# ──────────────────────────────────────────────────────────────────────────────
# Progress for one enrollment
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/{enrollment_id}/progress", response_model=CourseProgressOut)
async def get_progress(
    enrollment_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> CourseProgressOut:
    try:
        data = await enrollment_service.get_course_progress(
            db,
            enrollment_id=enrollment_id,
            learner_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return CourseProgressOut(**data)


# ──────────────────────────────────────────────────────────────────────────────
# Mark lesson complete
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{enrollment_id}/complete", response_model=EnrollmentOut)
async def mark_lesson_complete(
    enrollment_id: uuid.UUID,
    body: MarkLessonCompleteRequest,
    db: DbDep,
    current_user: CurrentUser,
) -> EnrollmentOut:
    try:
        enrollment = await enrollment_service.mark_lesson_complete(
            db,
            enrollment_id=enrollment_id,
            lesson_id=body.lesson_id,
            learner_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return EnrollmentOut.model_validate(enrollment)


# ──────────────────────────────────────────────────────────────────────────────
# Dismiss inactivity alert (goal 10)
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{enrollment_id}/dismiss-alert", response_model=EnrollmentOut)
async def dismiss_alert(
    enrollment_id: uuid.UUID,
    db: DbDep,
    current_user: CurrentUser,
) -> EnrollmentOut:
    try:
        enrollment = await enrollment_service.dismiss_alert(
            db,
            enrollment_id=enrollment_id,
            learner_id=current_user.id,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc))
    return EnrollmentOut.model_validate(enrollment)


# ──────────────────────────────────────────────────────────────────────────────
# CSV export (instructor only)
# ──────────────────────────────────────────────────────────────────────────────

@router.get(
    "/course/{course_id}/progress.csv",
    dependencies=[Depends(require_instructor)],
)
async def export_progress_csv(
    course_id: uuid.UUID,
    db: DbDep,
) -> StreamingResponse:
    filename = f"course_{course_id}_progress.csv"
    return StreamingResponse(
        csv_service.generate_course_progress_csv(db, course_id),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )