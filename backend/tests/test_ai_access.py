import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock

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
