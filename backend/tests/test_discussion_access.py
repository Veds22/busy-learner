import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

from app.models.user import UserRole
from app.services.discussion_service import _assert_course_access


class ScalarResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class DiscussionAccessTests(unittest.IsolatedAsyncioTestCase):
    async def test_instructor_enrolled_in_another_course_can_access_discussions(self) -> None:
        instructor_id = uuid.uuid4()
        course_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(SimpleNamespace(instructor_id=uuid.uuid4())),
            ScalarResult(SimpleNamespace(learner_id=instructor_id)),
        ]

        await _assert_course_access(
            db,
            course_id=course_id,
            user_id=instructor_id,
            role=UserRole.instructor,
        )

        self.assertEqual(db.execute.await_count, 2)

    async def test_course_owner_can_access_discussions_without_enrollment(self) -> None:
        instructor_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.return_value = ScalarResult(
            SimpleNamespace(instructor_id=instructor_id)
        )

        await _assert_course_access(
            db,
            course_id=uuid.uuid4(),
            user_id=instructor_id,
            role=UserRole.instructor,
        )

        db.execute.assert_awaited_once()

    async def test_non_enrolled_instructor_is_denied_discussion_access(self) -> None:
        instructor_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.side_effect = [
            ScalarResult(SimpleNamespace(instructor_id=uuid.uuid4())),
            ScalarResult(None),
        ]

        with self.assertRaisesRegex(ValueError, "must be enrolled"):
            await _assert_course_access(
                db,
                course_id=uuid.uuid4(),
                user_id=instructor_id,
                role=UserRole.instructor,
            )
