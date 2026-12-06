import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DiscussionThread(Base):
    __tablename__ = "discussion_threads"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    course_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("courses.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # nullable — thread can be course-level or lesson-level
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("lessons.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    course: Mapped["Course"] = relationship(  # noqa: F821
        "Course", back_populates="discussion_threads", lazy="select"
    )
    lesson: Mapped["Lesson"] = relationship(  # noqa: F821
        "Lesson", back_populates="discussion_threads", lazy="select"
    )
    posts: Mapped[list["DiscussionPost"]] = relationship(
        "DiscussionPost",
        back_populates="thread",
        lazy="select",
        cascade="all, delete-orphan",
        order_by="DiscussionPost.created_at",
    )

    def __repr__(self) -> str:
        return f"<DiscussionThread '{self.title}'>"


class DiscussionPost(Base):
    __tablename__ = "discussion_posts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    thread_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("discussion_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # One level of nesting: reply to another post in the same thread
    parent_post_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("discussion_posts.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
    # Soft-delete: set by learner to hide own post; instructor can hard-delete
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    thread: Mapped[DiscussionThread] = relationship(
        "DiscussionThread", back_populates="posts", lazy="select"
    )
    author: Mapped["User"] = relationship(  # noqa: F821
        "User", back_populates="discussion_posts", lazy="select"
    )

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None

    def __repr__(self) -> str:
        return f"<DiscussionPost by={self.author_id} deleted={self.is_deleted}>"