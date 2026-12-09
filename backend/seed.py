"""
Seed script — populates the DB with realistic demo data.
Run once against a fresh DB:
    uv run python seed.py
    # or: python seed.py

Creates:
  - 2 instructors, 5 learners
  - 3 courses (1 draft, 2 published) with lessons
  - Enrollments + lesson completions
  - Discussion threads and posts
  - Activity log entries (auto-created by services)
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal, create_all_tables
from app.models.course import Course, CourseStatus
from app.models.discussion import DiscussionPost, DiscussionThread
from app.models.enrollment import Enrollment, LessonCompletion, ProgressStatus
from app.models.lesson import Lesson
from app.models.user import User, UserRole
from app.services.auth_service import hash_password


def _now(offset_days: int = 0) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=offset_days)


async def seed(db: AsyncSession) -> None:
    print("Seeding database...")

    # ── Users ──────────────────────────────────────────────────────────────────
    instructor1 = User(
        email="alice@example.com",
        hashed_password=hash_password("password123"),
        full_name="Alice Instructor",
        role=UserRole.instructor,
    )
    instructor2 = User(
        email="bob@example.com",
        hashed_password=hash_password("password123"),
        full_name="Bob Instructor",
        role=UserRole.instructor,
    )
    learners = [
        User(
            email=f"learner{i}@example.com",
            hashed_password=hash_password("password123"),
            full_name=f"Learner {i}",
            role=UserRole.learner,
        )
        for i in range(1, 6)
    ]
    db.add_all([instructor1, instructor2, *learners])
    await db.flush()
    print(f"  Created {2 + len(learners)} users.")

    # ── Courses ────────────────────────────────────────────────────────────────
    course_python = Course(
        instructor_id=instructor1.id,
        title="Python for Beginners",
        description="Learn Python from scratch. No experience required.",
        category="Programming",
        status=CourseStatus.published,
    )
    course_data = Course(
        instructor_id=instructor1.id,
        title="Data Analysis with Pandas",
        description="Practical data manipulation and visualisation using Pandas and Matplotlib.",
        category="Data Science",
        status=CourseStatus.published,
    )
    course_draft = Course(
        instructor_id=instructor2.id,
        title="Advanced FastAPI Patterns",
        description="Deep dive into async patterns, dependency injection, and testing in FastAPI.",
        category="Web Development",
        status=CourseStatus.draft,
    )
    db.add_all([course_python, course_data, course_draft])
    await db.flush()
    print("  Created 3 courses.")

    # ── Lessons ────────────────────────────────────────────────────────────────
    python_lessons = [
        Lesson(
            course_id=course_python.id,
            title="Setting Up Python",
            content="Install Python 3.11+, create a virtual environment, and run your first script.",
            position=1,
        ),
        Lesson(
            course_id=course_python.id,
            title="Variables and Data Types",
            content="Integers, floats, strings, booleans, and None. Duck typing explained.",
            position=2,
        ),
        Lesson(
            course_id=course_python.id,
            title="Control Flow",
            content="if/elif/else, for loops, while loops, break, continue, and comprehensions.",
            position=3,
        ),
        Lesson(
            course_id=course_python.id,
            title="Functions and Modules",
            content="def, return, *args, **kwargs, lambda, and how to import modules.",
            position=4,
        ),
    ]
    pandas_lessons = [
        Lesson(
            course_id=course_data.id,
            title="Introduction to Pandas",
            content="Series, DataFrames, reading CSV files, and basic exploration.",
            position=1,
        ),
        Lesson(
            course_id=course_data.id,
            title="Data Cleaning",
            content="Handling missing values, duplicates, type casting, and string operations.",
            position=2,
        ),
        Lesson(
            course_id=course_data.id,
            title="GroupBy and Aggregation",
            content="groupby(), agg(), pivot_table(), and merge/join operations.",
            position=3,
        ),
    ]
    draft_lessons = [
        Lesson(
            course_id=course_draft.id,
            title="Dependency Injection Deep Dive",
            content="Understanding FastAPI's DI system, scopes, and testing with overrides.",
            position=1,
        ),
    ]
    all_lessons = [*python_lessons, *pandas_lessons, *draft_lessons]
    db.add_all(all_lessons)
    await db.flush()
    print(f"  Created {len(all_lessons)} lessons.")

    # ── Enrollments + Completions ───────────────────────────────────────────────
    # learner1: completed Python course
    enroll1 = Enrollment(
        learner_id=learners[0].id,
        course_id=course_python.id,
        progress=ProgressStatus.completed,
        enrolled_at=_now(30),
        last_activity_at=_now(2),
        completed_at=_now(2),
        alert_dismissed=False,
    )
    db.add(enroll1)
    await db.flush()
    for lesson in python_lessons:
        db.add(LessonCompletion(
            enrollment_id=enroll1.id,
            lesson_id=lesson.id,
            completed_at=_now(5),
        ))

    # learner2: in-progress on Python (2/4 lessons done)
    enroll2 = Enrollment(
        learner_id=learners[1].id,
        course_id=course_python.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(20),
        last_activity_at=_now(3),
        alert_dismissed=False,
    )
    db.add(enroll2)
    await db.flush()
    for lesson in python_lessons[:2]:
        db.add(LessonCompletion(
            enrollment_id=enroll2.id,
            lesson_id=lesson.id,
            completed_at=_now(10),
        ))

    # learner3: enrolled in Python but inactive (triggers alert)
    enroll3 = Enrollment(
        learner_id=learners[2].id,
        course_id=course_python.id,
        progress=ProgressStatus.not_started,
        enrolled_at=_now(20),
        last_activity_at=None,
        alert_dismissed=False,
    )
    db.add(enroll3)

    # learner4: enrolled in Pandas, in progress
    enroll4 = Enrollment(
        learner_id=learners[3].id,
        course_id=course_data.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(15),
        last_activity_at=_now(1),
        alert_dismissed=False,
    )
    db.add(enroll4)
    await db.flush()
    db.add(LessonCompletion(
        enrollment_id=enroll4.id,
        lesson_id=pandas_lessons[0].id,
        completed_at=_now(1),
    ))

    # learner5: enrolled in both courses
    enroll5a = Enrollment(
        learner_id=learners[4].id,
        course_id=course_python.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(10),
        last_activity_at=_now(5),
        alert_dismissed=False,
    )
    enroll5b = Enrollment(
        learner_id=learners[4].id,
        course_id=course_data.id,
        progress=ProgressStatus.not_started,
        enrolled_at=_now(5),
        last_activity_at=None,
        alert_dismissed=False,
    )
    db.add_all([enroll5a, enroll5b])
    await db.flush()
    db.add(LessonCompletion(
        enrollment_id=enroll5a.id,
        lesson_id=python_lessons[0].id,
        completed_at=_now(5),
    ))
    print("  Created enrollments and lesson completions.")

    # ── Discussion Threads & Posts ─────────────────────────────────────────────
    thread1 = DiscussionThread(
        course_id=course_python.id,
        lesson_id=python_lessons[0].id,
        created_by=learners[0].id,
        title="Help with virtual environments on Windows",
    )
    thread2 = DiscussionThread(
        course_id=course_python.id,
        lesson_id=None,
        created_by=instructor1.id,
        title="Welcome to Python for Beginners!",
    )
    thread3 = DiscussionThread(
        course_id=course_data.id,
        lesson_id=pandas_lessons[1].id,
        created_by=learners[3].id,
        title="Best way to handle NaN in numeric columns?",
    )
    db.add_all([thread1, thread2, thread3])
    await db.flush()

    posts = [
        DiscussionPost(
            thread_id=thread2.id,
            author_id=instructor1.id,
            content="Welcome everyone! Feel free to ask questions in the relevant lesson threads.",
            parent_post_id=None,
        ),
        DiscussionPost(
            thread_id=thread2.id,
            author_id=learners[0].id,
            content="Thanks! Really excited to get started.",
            parent_post_id=None,
        ),
        DiscussionPost(
            thread_id=thread1.id,
            author_id=learners[0].id,
            content="I keep getting 'python is not recognized' even after adding to PATH. Any tips?",
            parent_post_id=None,
        ),
        DiscussionPost(
            thread_id=thread1.id,
            author_id=instructor1.id,
            content="Try restarting your terminal after updating PATH. Also check with `where python` in cmd.",
            parent_post_id=None,
        ),
        DiscussionPost(
            thread_id=thread3.id,
            author_id=learners[3].id,
            content="Should I use fillna(0) or dropna() for missing sales figures?",
            parent_post_id=None,
        ),
        DiscussionPost(
            thread_id=thread3.id,
            author_id=instructor1.id,
            content="It depends on context — fillna(0) if zero is meaningful, dropna() if the row is unusable.",
            parent_post_id=None,
        ),
    ]
    db.add_all(posts)
    await db.flush()
    print("  Created discussion threads and posts.")

    await db.commit()
    print("Seed complete.")


async def main() -> None:
    await create_all_tables()
    async with AsyncSessionLocal() as db:
        # Safety guard — only seed if users table is empty
        result = await db.execute(text("SELECT COUNT(*) FROM users"))
        count = result.scalar_one()
        if count > 0:
            print(f"Database already has {count} users — skipping seed.")
            return
        await seed(db)


if __name__ == "__main__":
    asyncio.run(main())