import unittest
import uuid
from unittest.mock import AsyncMock, patch

from app.models.course import Course, CourseStatus
from app.services import course_service


class CourseStatusTransitionTests(unittest.IsolatedAsyncioTestCase):
    async def test_transition_uses_course_status_state_machine(self) -> None:
        course = Course(
            id=uuid.uuid4(),
            title="Test course",
            status=CourseStatus.draft,
            instructor_id=uuid.uuid4(),
        )
        db = AsyncMock()

        with (
            patch.object(course_service, "_owned_course", new=AsyncMock(return_value=course)),
            patch.object(course_service, "append_log", new=AsyncMock()),
        ):
            result = await course_service.transition_course_status(
                db,
                course_id=course.id,
                instructor_id=course.instructor_id,
                new_status=CourseStatus.published,
            )

        self.assertIs(result, course)
        self.assertEqual(course.status, CourseStatus.published)
        db.commit.assert_awaited_once()

    async def test_transition_rejects_invalid_status_change(self) -> None:
        course = Course(
            id=uuid.uuid4(),
            title="Test course",
            status=CourseStatus.draft,
            instructor_id=uuid.uuid4(),
        )

        with patch.object(course_service, "_owned_course", new=AsyncMock(return_value=course)):
            with self.assertRaises(ValueError):
                await course_service.transition_course_status(
                    AsyncMock(),
                    course_id=course.id,
                    instructor_id=course.instructor_id,
                    new_status=CourseStatus.archived,
                )

    async def test_archived_course_can_be_restored_to_draft(self) -> None:
        course = Course(
            id=uuid.uuid4(),
            title="Archived course",
            status=CourseStatus.archived,
            instructor_id=uuid.uuid4(),
        )
        db = AsyncMock()

        with (
            patch.object(course_service, "_owned_course", new=AsyncMock(return_value=course)),
            patch.object(course_service, "append_log", new=AsyncMock()),
        ):
            result = await course_service.transition_course_status(
                db,
                course_id=course.id,
                instructor_id=course.instructor_id,
                new_status=CourseStatus.draft,
            )

        self.assertIs(result, course)
        self.assertEqual(course.status, CourseStatus.draft)
        db.commit.assert_awaited_once()
