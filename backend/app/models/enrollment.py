import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ProgressStatus(str, enum.Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    completed = "completed"

    # Valid transitions:
    #   not_started -> in_progress
    #   in_progress -> completed
    # Anything else (including backwards) -> rejected by server

    def can_transition_to(self, target: "ProgressStatus") -> bool:
        allowed = {
            ProgressStatus.not_started: {ProgressStatus.in_progress},
            ProgressStatus.in_progress: {ProgressStatus.completed},
            ProgressStatus.completed: set(),  # terminal state
        }
        return target in allowed.get(self, set())


class Enrollment(Base):
    __tablename__ = "enrollments"
    __table_args__ = (
        UniqueConstraint("learner_id", "course_id", name="uq_enrollment_learner_course"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    learner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    course_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    progress: Mapped[ProgressStatus] = mapped_column(
        Enum(ProgressStatus, name="progress_status"),
        nullable=False,
        default=ProgressStatus.not_started,
        index=True,
    )
    # Inactivity alert: dismissed flag; cleared on any progress update
    alert_dismissed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    enrolled_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    # Set when progress reaches "completed"
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    # Last lesson completion timestamp — used for inactivity detection
    last_activity_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    learner: Mapped["User"] = relationship(  # noqa: F821
        "User", back_populates="enrollments", lazy="select"
    )
    course: Mapped["Course"] = relationship(  # noqa: F821
        "Course", back_populates="enrollments", lazy="select"
    )
    lesson_completions: Mapped[list["LessonCompletion"]] = relationship(
        "LessonCompletion",
        back_populates="enrollment",
        lazy="select",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Enrollment learner={self.learner_id} course={self.course_id} [{self.progress}]>"


class LessonCompletion(Base):
    """Tracks which specific lessons a learner has completed within an enrollment."""

    __tablename__ = "lesson_completions"
    __table_args__ = (
        UniqueConstraint(
            "enrollment_id", "lesson_id", name="uq_lesson_completion_enrollment_lesson"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    enrollment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("enrollments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    lesson_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("lessons.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    enrollment: Mapped[Enrollment] = relationship(
        "Enrollment", back_populates="lesson_completions", lazy="select"
    )
    lesson: Mapped["Lesson"] = relationship(  # noqa: F821
        "Lesson", back_populates="completions", lazy="select"
    )