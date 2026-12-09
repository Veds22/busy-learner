import uuid
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from jose import JWTError

from app.services import auth_service


class ScalarResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class AuthRefreshTests(unittest.IsolatedAsyncioTestCase):
    async def test_refresh_rotates_session_and_issues_access_token(self) -> None:
        user_id = uuid.uuid4()
        session = SimpleNamespace(
            user_id=user_id,
            revoked_at=None,
            expires_at=datetime.now(timezone.utc) + timedelta(days=1),
        )
        user = SimpleNamespace(id=user_id, role="learner", is_active=True)
        db = AsyncMock()
        db.execute.return_value = ScalarResult(session)

        with (
            patch(
                "app.services.auth_service.decode_refresh_token",
                return_value={"sub": str(user_id), "jti": str(uuid.uuid4())},
            ),
            patch("app.services.auth_service.get_user_by_id", new=AsyncMock(return_value=user)),
            patch(
                "app.services.auth_service.create_access_token",
                return_value="new-access",
            ) as create_access,
            patch(
                "app.services.auth_service.create_refresh_session",
                new=AsyncMock(return_value="rotated-refresh"),
            ) as create_refresh,
        ):
            access, refresh = await auth_service.refresh_access_token(db, "old-refresh")

        self.assertEqual((access, refresh), ("new-access", "rotated-refresh"))
        self.assertIsNotNone(session.revoked_at)
        create_access.assert_called_once_with({"sub": str(user_id), "role": "learner"})
        create_refresh.assert_awaited_once_with(db, user_id)

    async def test_refresh_rejects_reuse_of_revoked_session(self) -> None:
        session = SimpleNamespace(
            revoked_at=datetime.now(timezone.utc),
            expires_at=datetime.now(timezone.utc) + timedelta(days=1),
        )
        db = AsyncMock()
        db.execute.return_value = ScalarResult(session)

        with patch(
            "app.services.auth_service.decode_refresh_token",
            return_value={"sub": str(uuid.uuid4()), "jti": str(uuid.uuid4())},
        ):
            with self.assertRaisesRegex(ValueError, "no longer valid"):
                await auth_service.refresh_access_token(db, "reused-refresh")

    def test_access_token_decoder_rejects_refresh_token(self) -> None:
        user_id = uuid.uuid4()
        token = auth_service.create_refresh_token(
            user_id=user_id,
            session_id=uuid.uuid4(),
            expires_at=datetime.now(timezone.utc) + timedelta(days=1),
        )

        with self.assertRaises(JWTError):
            auth_service.decode_access_token(token)
