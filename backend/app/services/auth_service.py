import uuid
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.refresh_session import RefreshSession
from app.models.user import User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# ── Password helpers ───────────────────────────────────────────────────────────

def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


# ── JWT helpers ────────────────────────────────────────────────────────────────

def create_access_token(data: dict) -> str:
    payload = {"type": "access", **data}
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )
    payload["exp"] = expire
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def decode_access_token(token: str) -> dict:
    """Raises JWTError if token is invalid or expired."""
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    if payload.get("type", "access") != "access":
        raise JWTError("Invalid token type")
    return payload


def create_refresh_token(
    *,
    user_id: uuid.UUID,
    session_id: uuid.UUID,
    expires_at: datetime,
) -> str:
    return jwt.encode(
        {
            "sub": str(user_id),
            "jti": str(session_id),
            "type": "refresh",
            "exp": expires_at,
        },
        settings.secret_key,
        algorithm=settings.algorithm,
    )


def decode_refresh_token(token: str) -> dict:
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    if payload.get("type") != "refresh":
        raise JWTError("Invalid token type")
    return payload


async def create_refresh_session(db: AsyncSession, user_id: uuid.UUID) -> str:
    session_id = uuid.uuid4()
    expires_at = datetime.now(timezone.utc) + timedelta(
        days=settings.refresh_token_expire_days
    )
    db.add(
        RefreshSession(
            id=session_id,
            user_id=user_id,
            expires_at=expires_at,
        )
    )
    return create_refresh_token(
        user_id=user_id,
        session_id=session_id,
        expires_at=expires_at,
    )


async def refresh_access_token(
    db: AsyncSession,
    refresh_token: str,
) -> tuple[str, str]:
    try:
        payload = decode_refresh_token(refresh_token)
        user_id = uuid.UUID(payload["sub"])
        session_id = uuid.UUID(payload["jti"])
    except (JWTError, KeyError, ValueError) as exc:
        raise ValueError("Invalid or expired refresh token.") from exc

    result = await db.execute(
        select(RefreshSession)
        .where(
            RefreshSession.id == session_id,
            RefreshSession.user_id == user_id,
        )
        .with_for_update()
    )
    session = result.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if session is None or session.revoked_at is not None or session.expires_at <= now:
        raise ValueError("Refresh session is no longer valid.")

    user = await get_user_by_id(db, str(user_id))
    if user is None or not user.is_active:
        session.revoked_at = now
        raise ValueError("User account is inactive.")

    session.revoked_at = now
    access_token = create_access_token({"sub": str(user.id), "role": user.role})
    rotated_refresh_token = await create_refresh_session(db, user.id)
    return access_token, rotated_refresh_token


async def revoke_refresh_session(db: AsyncSession, refresh_token: str) -> bool:
    try:
        payload = decode_refresh_token(refresh_token)
        session_id = uuid.UUID(payload["jti"])
    except (JWTError, KeyError, ValueError):
        return False

    result = await db.execute(
        select(RefreshSession)
        .where(RefreshSession.id == session_id)
        .with_for_update()
    )
    session = result.scalar_one_or_none()
    if session is None or session.revoked_at is not None:
        return False
    session.revoked_at = datetime.now(timezone.utc)
    return True


# ── DB helpers ─────────────────────────────────────────────────────────────────

async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: str) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def register_user(db: AsyncSession, email: str, password: str, full_name: str, role) -> User:
    """Create a new user. Raises ValueError if email already in use."""
    existing = await get_user_by_email(db, email)
    if existing:
        raise ValueError("Email already registered")

    user = User(
        email=email,
        hashed_password=hash_password(password),
        full_name=full_name,
        role=role,
    )
    db.add(user)
    await db.flush()  # get the UUID before commit
    return user


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User | None:
    """Return user if credentials are valid, else None."""
    user = await get_user_by_email(db, email)
    if not user or not verify_password(password, user.hashed_password):
        return None
    if not user.is_active:
        return None
    return user