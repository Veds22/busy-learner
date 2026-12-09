import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.services.enrollment_service import (
    bulk_enroll,
    list_course_enrollments,
    remove_course_enrollment,
)
from app.models.course import CourseStatus


class ScalarResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class RowResult:
    def __init__(self, rows):
        self.rows = rows

    def all(self):
        return self.rows


class ScalarsResult:
    def __init__(self, values):
        self.values = values

    def scalars(self):
        return iter(self.values)


class CourseEnrollmentManagementTests(unittest.IsolatedAsyncioTestCase):
    async def test_bulk_enroll_allows_owned_published_course(self) -> None:
        instructor_id = uuid.uuid4()
        course = SimpleNamespace(
            instructor_id=instructor_id,
            status=CourseStatus.published,
            title="Owned course",
        )
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(course),
            ScalarsResult([]),
            ScalarsResult([]),
        ]

        results = await bulk_enroll(
            db,
            course_id=uuid.uuid4(),
            emails=["unknown@example.com"],
            actor_id=instructor_id,
            instructor_id=instructor_id,
        )

        self.assertEqual(results[0]["status"], "unknown")
        db.commit.assert_awaited_once()

    async def test_bulk_enroll_rejects_course_owned_by_another_instructor(self) -> None:
        instructor_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.return_value = ScalarResult(
            SimpleNamespace(instructor_id=uuid.uuid4())
        )

        with self.assertRaisesRegex(PermissionError, "course owner"):
            await bulk_enroll(
                db,
                course_id=uuid.uuid4(),
                emails=["learner@example.com"],
                actor_id=instructor_id,
                instructor_id=instructor_id,
            )

        db.execute.assert_awaited_once()
        db.commit.assert_not_awaited()

    async def test_course_owner_can_list_enrolled_learners(self) -> None:
        instructor_id = uuid.uuid4()
        course_id = uuid.uuid4()
        enrollment = SimpleNamespace(
            id=uuid.uuid4(),
            learner_id=uuid.uuid4(),
            progress="in_progress",
            enrolled_at="2026-01-01",
            completed_at=None,
            last_activity_at=None,
        )
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(SimpleNamespace(instructor_id=instructor_id)),
            RowResult([(enrollment, "Learner One", "learner@example.com")]),
        ]

        learners = await list_course_enrollments(
            db,
            course_id=course_id,
            instructor_id=instructor_id,
        )

        self.assertEqual(len(learners), 1)
        self.assertEqual(learners[0]["learner_name"], "Learner One")
        self.assertEqual(learners[0]["learner_email"], "learner@example.com")

    async def test_course_learner_search_filters_by_email(self) -> None:
        instructor_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(SimpleNamespace(instructor_id=instructor_id)),
            RowResult([]),
        ]

        await list_course_enrollments(
            db,
            course_id=uuid.uuid4(),
            instructor_id=instructor_id,
            email_query="learner@example",
        )

        statement = db.execute.await_args_list[1].args[0]
        self.assertIn("%learner@example%", statement.compile().params.values())

    async def test_remove_deletes_enrollment_and_logs_action(self) -> None:
        instructor_id = uuid.uuid4()
        course_id = uuid.uuid4()
        enrollment = SimpleNamespace(
            id=uuid.uuid4(),
            learner_id=uuid.uuid4(),
        )
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(SimpleNamespace(instructor_id=instructor_id)),
            ScalarResult(enrollment),
        ]

        with patch(
            "app.services.enrollment_service.append_log",
            new=AsyncMock(),
        ) as append_log:
            await remove_course_enrollment(
                db,
                course_id=course_id,
                enrollment_id=enrollment.id,
                instructor_id=instructor_id,
            )

        db.delete.assert_awaited_once_with(enrollment)
        db.commit.assert_awaited_once()
        self.assertEqual(
            append_log.await_args.kwargs["event_type"].value,
            "enrollment_removed",
        )

    async def test_non_owner_cannot_remove_course_enrollment(self) -> None:
        instructor_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.return_value = ScalarResult(
            SimpleNamespace(instructor_id=uuid.uuid4())
        )

        with self.assertRaisesRegex(PermissionError, "course owner"):
            await remove_course_enrollment(
                db,
                course_id=uuid.uuid4(),
                enrollment_id=uuid.uuid4(),
                instructor_id=instructor_id,
            )

        db.delete.assert_not_awaited()
