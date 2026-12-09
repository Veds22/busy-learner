import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock
import uuid

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.dependencies.auth import get_current_user
from app.dependencies.db import get_db
from app.models.user import UserRole
from app.routers.ai import router as ai_router


class AIEndpointAccessTests(unittest.TestCase):
    def test_instructor_is_forbidden_from_ai_endpoint(self) -> None:
        app = FastAPI()
        app.include_router(ai_router)

        async def instructor_user():
            return SimpleNamespace(role=UserRole.instructor)

        async def fake_db():
            yield AsyncMock()

        app.dependency_overrides[get_current_user] = instructor_user
        app.dependency_overrides[get_db] = fake_db

        with TestClient(app) as client:
            response = client.post(
                "/api/ai/ask",
                json={"mode": "recommend", "question": "Suggest a course"},
            )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"], "Learner access required")

    def test_learner_cannot_query_a_lesson_outside_enrolled_courses(self) -> None:
        app = FastAPI()
        app.include_router(ai_router)
        learner = SimpleNamespace(role=UserRole.learner, id=uuid.uuid4())
        db = AsyncMock()
        db.execute.return_value = SimpleNamespace(scalar_one_or_none=lambda: None)

        async def learner_user():
            return learner

        async def fake_db():
            yield db

        app.dependency_overrides[get_current_user] = learner_user
        app.dependency_overrides[get_db] = fake_db

        with TestClient(app) as client:
            response = client.post(
                "/api/ai/ask",
                json={
                    "mode": "lesson_qa",
                    "question": "Explain this lesson",
                    "lesson_id": str(uuid.uuid4()),
                },
            )

        self.assertEqual(response.status_code, 404)
        self.assertEqual(
            response.json()["detail"],
            "Lesson is not available in your enrolled courses.",
        )
