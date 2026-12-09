import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class LogEventType(str, enum.Enum):
    # Course lifecycle
    course_created = "course_created"
    course_updated = "course_updated"
    course_published = "course_published"
    course_archived = "course_archived"
    course_restored = "course_restored"

    # Lesson lifecycle
    lesson_created = "lesson_created"
    lesson_updated = "lesson_updated"
    lesson_deleted = "lesson_deleted"
    lesson_reordered = "lesson_reordered"

    # Enrollment events
    enrollment_created = "enrollment_created"
    enrollment_bulk = "enrollment_bulk"
    enrollment_removed = "enrollment_removed"
    progress_updated = "progress_updated"

    # Discussion
    thread_created = "thread_created"
    post_created = "post_created"
    post_deleted = "post_deleted"

    # Auth
    user_registered = "user_registered"


class ActivityLog(Base):
    """Append-only audit log — no UPDATE or DELETE should be issued against this table."""

    __tablename__ = "activity_log"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    actor_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    course_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("courses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    event_type: Mapped[LogEventType] = mapped_column(
        Enum(LogEventType, name="log_event_type"), nullable=False, index=True
    )
    # Human-readable summary of what happened
    description: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    # Optional JSON payload (e.g. {"old_status": "draft", "new_status": "published"})
    # Note: 'metadata' is reserved by SQLAlchemy's DeclarativeBase; using 'extra_data'
    extra_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    # Relationships — read-only; never mutate log via relationships
    actor: Mapped["User"] = relationship(  # noqa: F821
        "User", back_populates="activity_logs", lazy="select"
    )
    course: Mapped["Course"] = relationship(  # noqa: F821
        "Course", back_populates="activity_logs", lazy="select"
    )

    def __repr__(self) -> str:
        return f"<ActivityLog {self.event_type} by={self.actor_id}>"