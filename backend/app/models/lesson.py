import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    course_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False, default="")
    # 1-based ordering within a course; instructor controls order explicitly
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    course: Mapped["Course"] = relationship(  # noqa: F821
        "Course", back_populates="lessons", lazy="select"
    )
    completions: Mapped[list["LessonCompletion"]] = relationship(  # noqa: F821
        "LessonCompletion",
        back_populates="lesson",
        lazy="select",
        cascade="all, delete-orphan",
    )
    discussion_threads: Mapped[list["DiscussionThread"]] = relationship(  # noqa: F821
        "DiscussionThread", back_populates="lesson", lazy="select"
    )
    resources: Mapped[list["LessonResource"]] = relationship(  # noqa: F821
        "LessonResource",
        back_populates="lesson",
        lazy="select",
        cascade="all, delete-orphan",
    )
    external_resources: Mapped[list["LessonExternalResource"]] = relationship(  # noqa: F821
        "LessonExternalResource",
        back_populates="lesson",
        lazy="select",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Lesson '{self.title}' pos={self.position}>"