import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

from app.routers.activity_log import list_activity_log


class ScalarResult:
    def scalar_one(self):
        return 0


class RowsResult:
    def all(self):
        return []


class ActivityLogAccessTests(unittest.IsolatedAsyncioTestCase):
    async def test_activity_query_is_limited_to_owned_courses(self) -> None:
        owner_id = uuid.uuid4()
        db = AsyncMock()
        db.execute.side_effect = [ScalarResult(), RowsResult()]

        response = await list_activity_log(
            db,
            current_user=SimpleNamespace(id=owner_id),
            course_id=None,
            actor_id=None,
            event_type=None,
            page=1,
            page_size=10,
        )

        self.assertEqual(response["items"], [])
        count_statement = db.execute.await_args_list[0].args[0]
        compiled = count_statement.compile()
        self.assertIn("courses.instructor_id", str(compiled))
        self.assertIn(owner_id, compiled.params.values())
