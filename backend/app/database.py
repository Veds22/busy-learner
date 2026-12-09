from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import settings

engine = create_async_engine(
    settings.database_url,
    echo=False,          # set True locally to log SQL
    pool_pre_ping=True,  # avoids stale connection errors on Supabase free tier
    pool_size=5,
    max_overflow=10,
    connect_args={"ssl": False} if settings.debug else {},    
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
    autocommit=False,
)


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
    pass


async def create_all_tables() -> None:
    """Create all tables that don't exist yet.
    Used on startup; in production use Alembic migrations instead.
    """
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(
            text("ALTER TYPE log_event_type ADD VALUE IF NOT EXISTS 'enrollment_removed'")
        )