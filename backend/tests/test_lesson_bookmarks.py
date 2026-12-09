import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.routers.lessons import (
    get_lesson_bookmark,
    remove_lesson_bookmark,
    save_lesson_bookmark,
)


class LessonBookmarkRouteTests(unittest.IsolatedAsyncioTestCase):
    async def test_get_returns_saved_state_for_current_user(self) -> None:
        course_id = uuid.uuid4()
        lesson_id = uuid.uuid4()
        user_id = uuid.uuid4()
        with patch(
            "app.routers.lessons.lesson_service.get_lesson_bookmark",
            new=AsyncMock(return_value=True),
        ) as get_bookmark:
            response = await get_lesson_bookmark(
                course_id=course_id,
                lesson_id=lesson_id,
                db=AsyncMock(),
                current_user=SimpleNamespace(id=user_id),
            )

        self.assertEqual(response, {"saved": True})
        self.assertEqual(get_bookmark.await_args.kwargs["user_id"], user_id)

    async def test_put_saves_lesson_for_current_user(self) -> None:
        course_id = uuid.uuid4()
        lesson_id = uuid.uuid4()
        user_id = uuid.uuid4()
        with patch(
            "app.routers.lessons.lesson_service.save_lesson_bookmark",
            new=AsyncMock(return_value=True),
        ) as save_bookmark:
            response = await save_lesson_bookmark(
                course_id=course_id,
                lesson_id=lesson_id,
                db=AsyncMock(),
                current_user=SimpleNamespace(id=user_id),
            )

        self.assertEqual(response, {"saved": True})
        self.assertEqual(save_bookmark.await_args.kwargs["lesson_id"], lesson_id)

    async def test_delete_removes_lesson_from_saved_items(self) -> None:
        course_id = uuid.uuid4()
        lesson_id = uuid.uuid4()
        with patch(
            "app.routers.lessons.lesson_service.remove_lesson_bookmark",
            new=AsyncMock(return_value=False),
        ):
            response = await remove_lesson_bookmark(
                course_id=course_id,
                lesson_id=lesson_id,
                db=AsyncMock(),
                current_user=SimpleNamespace(id=uuid.uuid4()),
            )

        self.assertEqual(response, {"saved": False})
