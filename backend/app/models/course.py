import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class CourseStatus(str, enum.Enum):
    draft = "draft"
    published = "published"
    archived = "archived"

    # Valid transitions:
    #   draft      -> published  (only if course has >=1 lesson)
    #   published  -> archived
    #   archived   -> draft      (restore)
    # Anything else -> 422

    def can_transition_to(self, target: "CourseStatus") -> bool:
        allowed = {
            CourseStatus.draft: {CourseStatus.published},
            CourseStatus.published: {CourseStatus.archived},
            CourseStatus.archived: {CourseStatus.draft},
        }
        return target in allowed.get(self, set())


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    instructor_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    status: Mapped[CourseStatus] = mapped_column(
        Enum(CourseStatus, name="course_status"),
        nullable=False,
        default=CourseStatus.draft,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    instructor: Mapped["User"] = relationship(  # noqa: F821
        "User", back_populates="courses", lazy="select"
    )
    lessons: Mapped[list["Lesson"]] = relationship(  # noqa: F821
        "Lesson",
        back_populates="course",
        lazy="select",
        order_by="Lesson.position",
        cascade="all, delete-orphan",
    )
    enrollments: Mapped[list["Enrollment"]] = relationship(  # noqa: F821
        "Enrollment", back_populates="course", lazy="select", cascade="all, delete-orphan"
    )
    activity_logs: Mapped[list["ActivityLog"]] = relationship(  # noqa: F821
        "ActivityLog", back_populates="course", lazy="select"
    )
    discussion_threads: Mapped[list["DiscussionThread"]] = relationship(  # noqa: F821
        "DiscussionThread", back_populates="course", lazy="select", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Course '{self.title}' [{self.status}]>"