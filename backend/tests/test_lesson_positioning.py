import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

from app.services import lesson_service


class LessonPositioningTests(unittest.IsolatedAsyncioTestCase):
    async def test_create_appends_and_normalizes_existing_positions(self) -> None:
        course_id = uuid.uuid4()
        instructor_id = uuid.uuid4()
        first = SimpleNamespace(id=uuid.uuid4(), position=1)
        second = SimpleNamespace(id=uuid.uuid4(), position=1)
        db_course = SimpleNamespace(id=course_id, instructor_id=instructor_id)
        db = AsyncMock()
        db.add = Mock()
        db.execute.side_effect = [
            SimpleNamespace(scalar_one_or_none=lambda: db_course),
            SimpleNamespace(scalars=lambda: [first, second]),
        ]

        with patch(
            "app.services.lesson_service.append_log",
            new=AsyncMock(),
        ):
            lesson = await lesson_service.create_lesson(
                db,
                course_id=course_id,
                instructor_id=instructor_id,
                title="Final topic",
            )

        self.assertEqual((first.position, second.position, lesson.position), (1, 2, 3))

    async def test_create_at_position_shifts_following_lessons(self) -> None:
        course_id = uuid.uuid4()
        instructor_id = uuid.uuid4()
        first = SimpleNamespace(id=uuid.uuid4(), position=1)
        second = SimpleNamespace(id=uuid.uuid4(), position=2)
        db_course = SimpleNamespace(id=course_id, instructor_id=instructor_id)
        db = AsyncMock()
        db.add = Mock()
        db.execute.side_effect = [
            SimpleNamespace(scalar_one_or_none=lambda: db_course),
            SimpleNamespace(scalars=lambda: [first, second]),
        ]

        with patch(
            "app.services.lesson_service.append_log",
            new=AsyncMock(),
        ):
            lesson = await lesson_service.create_lesson(
                db,
                course_id=course_id,
                instructor_id=instructor_id,
                title="Inserted topic",
                position=2,
            )

        self.assertEqual((first.position, lesson.position, second.position), (1, 2, 3))
