"""
Seed script — populates the Busy Learner DB with structured demo courses,
Markdown lessons, YouTube video links, official documentation links,
downloadable file attachments, enrollments, completions, bookmarks,
discussions, and activity logs.

Run once against a fresh DB:
    uv run python seed.py
    # or: python seed.py
"""
from __future__ import annotations

import asyncio
import json
from datetime import datetime, timedelta, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal, create_all_tables
from app.models.activity_log import ActivityLog, LogEventType
from app.models.course import Course, CourseStatus
from app.models.discussion import DiscussionPost, DiscussionThread
from app.models.enrollment import Enrollment, LessonCompletion, ProgressStatus
from app.models.lesson import Lesson
from app.models.lesson_bookmark import LessonBookmark
from app.models.lesson_external_resource import LessonExternalResource
from app.models.lesson_resource import LessonResource
from app.models.user import User, UserRole
from app.services.auth_service import hash_password


def _now(offset_days: int = 0, offset_hours: int = 0) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=offset_days, hours=offset_hours)


def _md_file(lesson_id, file_name: str, markdown_text: str) -> LessonResource:
    raw = markdown_text.strip().encode("utf-8")
    return LessonResource(
        lesson_id=lesson_id,
        file_name=file_name,
        content_type="text/markdown",
        size_bytes=len(raw),
        data=raw,
    )


def _csv_file(lesson_id, file_name: str, csv_text: str) -> LessonResource:
    raw = csv_text.strip().encode("utf-8")
    return LessonResource(
        lesson_id=lesson_id,
        file_name=file_name,
        content_type="text/csv",
        size_bytes=len(raw),
        data=raw,
    )


async def seed(db: AsyncSession) -> None:
    print("Seeding Busy Learner database...")

    # ── 1. Users ───────────────────────────────────────────────────────────────
    instructor1 = User(
        email="alice@example.com",
        hashed_password=hash_password("password123"),
        full_name="Alice Sharma",
        role=UserRole.instructor,
    )
    instructor2 = User(
        email="bob@example.com",
        hashed_password=hash_password("password123"),
        full_name="Bob Verma",
        role=UserRole.instructor,
    )
    instructor3 = User(
        email="claire@example.com",
        hashed_password=hash_password("password123"),
        full_name="Claire Nair",
        role=UserRole.instructor,
    )
    learners = [
        User(
            email=f"learner{i}@example.com",
            hashed_password=hash_password("password123"),
            full_name=name,
            role=UserRole.learner,
        )
        for i, name in enumerate(
            [
                "Aarav Mehta (Learner 1)",
                "Diya Kapoor (Learner 2)",
                "Rohan Gupta (Learner 3)",
                "Sneha Iyer (Learner 4)",
                "Kabir Joshi (Learner 5)",
                "Ananya Rao (Learner 6)",
            ],
            start=1,
        )
    ]
    db.add_all([instructor1, instructor2, instructor3, *learners])
    await db.flush()
    print(f"  Created {3 + len(learners)} users (password: password123).")

    # ── 2. Structured Courses ──────────────────────────────────────────────────
    course_python = Course(
        instructor_id=instructor1.id,
        title="Python Foundations for Backend Developers",
        description=(
            "Build rock-solid Python 3.11+ fundamentals: virtual environments, typing, "
            "data structures, error handling, and clean modular packages."
        ),
        category="Programming",
        status=CourseStatus.published,
    )
    course_pandas = Course(
        instructor_id=instructor1.id,
        title="Applied Data Analysis with Pandas",
        description=(
            "Load, clean, reshape, and aggregate messy real-world CSV datasets using "
            "modern Pandas 2.x idioms and reproducible pipelines."
        ),
        category="Data Science",
        status=CourseStatus.published,
    )
    course_fastapi = Course(
        instructor_id=instructor2.id,
        title="Production REST APIs with FastAPI & Async SQLAlchemy",
        description=(
            "Design layered FastAPI services with Pydantic v2 validation, async PostgreSQL "
            "sessions, JWT authentication, and pytest integration tests."
        ),
        category="Web Development",
        status=CourseStatus.published,
    )
    course_rag = Course(
        instructor_id=instructor3.id,
        title="Practical LLM & RAG Engineering",
        description=(
            "Move beyond toy prompts: chunking strategies, embeddings, hybrid search, "
            "grounding guardrails, and streaming responses with SSE."
        ),
        category="AI & Machine Learning",
        status=CourseStatus.published,
    )
    course_draft = Course(
        instructor_id=instructor2.id,
        title="Automated API & Security Testing with Pytest",
        description=(
            "Draft syllabus covering boundary testing, auth token revocation checks, "
            "rate-limit assertions, and CI test fixtures."
        ),
        category="Software Testing",
        status=CourseStatus.draft,
    )
    course_archived = Course(
        instructor_id=instructor3.id,
        title="Legacy Flask 1.x Migration Workshop",
        description="Archived reference guide for migrating synchronous Flask apps to FastAPI.",
        category="Web Development",
        status=CourseStatus.archived,
    )

    courses = [
        course_python,
        course_pandas,
        course_fastapi,
        course_rag,
        course_draft,
        course_archived,
    ]
    db.add_all(courses)
    await db.flush()
    print(f"  Created {len(courses)} structured courses.")

    # ── 3. Structured Markdown Lessons ─────────────────────────────────────────
    python_lessons = [
        Lesson(
            course_id=course_python.id,
            title="1. Environment Setup & Project Structure",
            position=1,
            content="""## Learning Objectives
- Isolate project dependencies using `venv` or `uv`.
- Organize code into `src/` packages with `pyproject.toml`.

## Key Commands
```bash
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
python -m pip install --upgrade pip
```

## Practice Checklist
1. Create a fresh folder named `hello-backend`.
2. Initialize a virtual environment and verify `which python` points inside `.venv`.
3. Add a `.gitignore` file before your first commit.
""",
        ),
        Lesson(
            course_id=course_python.id,
            title="2. Core Data Structures & Type Hints",
            position=2,
            content="""## Choosing the Right Container
- **`list`**: Ordered, mutable sequences (`items: list[str]`).
- **`dict`**: Key-value lookups in $O(1)$ average time (`scores: dict[str, int]`).
- **`set`**: Fast membership checks and deduplication (`seen_ids: set[int]`).
- **`tuple`**: Fixed-length immutable records (`point: tuple[float, float]`).

## Example with Modern Type Hints
```python
def summarize_scores(records: list[tuple[str, int]]) -> dict[str, float]:
    totals: dict[str, list[int]] = {}
    for user, score in records:
        totals.setdefault(user, []).append(score)
    return {user: sum(vals) / len(vals) for user, vals in totals.items()}
```
""",
        ),
        Lesson(
            course_id=course_python.id,
            title="3. Control Flow, Comprehensions & Iterators",
            position=3,
            content="""## Readable Iteration Patterns
Use comprehensions for simple transformations, and generator expressions when processing large streams without loading everything into memory.

```python
active_emails = [
    u["email"].strip().lower()
    for u in users
    if u.get("is_active")
]

# Memory-friendly generator sum
total_bytes = sum(chunk.size for chunk in stream_chunks())
```

## Guard Clauses
Prefer early `return` / `continue` statements over deeply nested `if/else` blocks.
""",
        ),
        Lesson(
            course_id=course_python.id,
            title="4. Functions, Exceptions & Modular Packages",
            position=4,
            content="""## Designing Clean Functions
- Keep functions focused on a single responsibility.
- Raise specific domain exceptions (`ValueError`, custom subclasses) in service layers, and translate them to HTTP status codes at the API boundary.

```python
class EnrollmentError(Exception):
    pass

def validate_seat_limit(enrolled: int, capacity: int) -> None:
    if enrolled >= capacity:
        raise EnrollmentError(f"Course is full ({enrolled}/{capacity}).")
```
""",
        ),
    ]

    pandas_lessons = [
        Lesson(
            course_id=course_pandas.id,
            title="1. Inspecting Series & DataFrames",
            position=1,
            content="""## First 5 Minutes with a New Dataset
Always inspect row counts, column dtypes, and missing values before writing transformations:

```python
import pandas as pd

df = pd.read_csv("sales_q1.csv")
print(df.shape)
print(df.dtypes)
print(df.isna().sum())
```
""",
        ),
        Lesson(
            course_id=course_pandas.id,
            title="2. Cleaning Missing Values & Data Types",
            position=2,
            content="""## Standard Cleaning Pipeline
1. Strip whitespace and normalize string casing (`str.strip().str.lower()`).
2. Parse timestamps explicitly with `pd.to_datetime(..., utc=True)`.
3. Decide whether missing numeric fields should be imputed (`fillna`) or dropped (`dropna(subset=[...])`).

```python
clean_df = (
    df.assign(
        region=df["region"].str.strip().str.title(),
        revenue=pd.to_numeric(df["revenue"], errors="coerce").fillna(0.0),
    )
    .drop_duplicates(subset=["order_id"])
)
```
""",
        ),
        Lesson(
            course_id=course_pandas.id,
            title="3. GroupBy Aggregations & Window Metrics",
            position=3,
            content="""## Named Aggregations
Use named `.agg()` tuples so output columns have predictable, flat names:

```python
summary = (
    clean_df.groupby("region", as_index=False)
    .agg(
        orders=("order_id", "count"),
        total_revenue=("revenue", "sum"),
        avg_order_value=("revenue", "mean"),
    )
    .sort_values("total_revenue", ascending=False)
)
```
""",
        ),
    ]

    fastapi_lessons = [
        Lesson(
            course_id=course_fastapi.id,
            title="1. Layered Architecture: Routers, Services & Schemas",
            position=1,
            content="""## Separation of Concerns
- **Routers (`app/routers/`)**: Parse path/query/body inputs, enforce auth dependencies, and map exceptions to HTTP codes.
- **Schemas (`app/schemas/`)**: Pydantic v2 request/response contracts (`from_attributes=True`).
- **Services (`app/services/`)**: Pure business rules, state transitions, and database transactions.
""",
        ),
        Lesson(
            course_id=course_fastapi.id,
            title="2. Async SQLAlchemy 2.0 & Session Management",
            position=2,
            content="""## Avoiding Async Pitfalls
- Always configure `expire_on_commit=False` on `async_sessionmaker`.
- Use explicit `selectinload()` or joins instead of implicit lazy loading inside async endpoints.
- Enable `pool_pre_ping=True` when connecting to cloud Postgres providers.
""",
        ),
        Lesson(
            course_id=course_fastapi.id,
            title="3. JWT Access Tokens & Rotating Refresh Cookies",
            position=3,
            content="""## Dual-Token Auth Flow
1. Return a short-lived JWT `access_token` in JSON and store it in memory on the client.
2. Issue a long-lived `refresh_token` in an `HttpOnly`, `Secure`, `SameSite` cookie scoped to `/api/auth`.
3. Persist refresh session IDs (`jti`) in PostgreSQL so logout and token rotation immediately revoke old tokens.
""",
        ),
    ]

    rag_lessons = [
        Lesson(
            course_id=course_rag.id,
            title="1. Chunking & Metadata Enrichment",
            position=1,
            content="""## Why Chunking Quality Matters
Embedding an entire 40-page manual into one vector blurs specific facts. Split documents along semantic boundaries (headings, paragraphs) with 10–15% overlap, and attach metadata (`course_id`, `lesson_title`, `section`) to every chunk.
""",
        ),
        Lesson(
            course_id=course_rag.id,
            title="2. Grounding Prompts & Streaming with SSE",
            position=2,
            content="""## Preventing Hallucinations
Instruct the model to answer strictly from the retrieved lesson context and admit when information is absent. Stream tokens over HTTP using `text/event-stream` (`data: <token>\n\n`) with `X-Accel-Buffering: no` so reverse proxies flush chunks immediately.
""",
        ),
    ]

    draft_lessons = [
        Lesson(
            course_id=course_draft.id,
            title="1. Async Pytest Fixtures with HTTPX AsyncClient",
            position=1,
            content="""## Testing FastAPI Endpoints End-to-End
Use `httpx.AsyncClient` with `ASGITransport(app=app)` to test authentication headers, role guards (`403`), and state machine validation (`422`) without starting an external server.
""",
        ),
    ]

    archived_lessons = [
        Lesson(
            course_id=course_archived.id,
            title="1. Mapping Flask Blueprints to FastAPI Routers",
            position=1,
            content="Replace `flask.Blueprint` with `fastapi.APIRouter` and convert `@app.before_request` hooks into `Depends(...)` dependencies.",
        ),
    ]

    all_lessons = [
        *python_lessons,
        *pandas_lessons,
        *fastapi_lessons,
        *rag_lessons,
        *draft_lessons,
        *archived_lessons,
    ]
    db.add_all(all_lessons)
    await db.flush()
    print(f"  Created {len(all_lessons)} structured lessons.")

    # ── 4. External Links (YouTube Videos + Docs) & Downloadable Files ─────────
    external_links = [
        # Python course — YouTube + Official Docs
        LessonExternalResource(
            lesson_id=python_lessons[0].id,
            title="Python Virtual Environments (venv) Full Tutorial (Video)",
            url="https://www.youtube.com/watch?v=APOPm01BVrk",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[0].id,
            title="Official Python venv Documentation",
            url="https://docs.python.org/3/library/venv.html",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[0].id,
            title="uv Package Manager Guide",
            url="https://docs.astral.sh/uv/",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[1].id,
            title="Python Type Hinting & Annotations Explained (Video)",
            url="https://www.youtube.com/watch?v=QORvB__juZE",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[1].id,
            title="Python typing Module Reference",
            url="https://docs.python.org/3/library/typing.html",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[2].id,
            title="Python List Comprehensions & Generators (Video)",
            url="https://www.youtube.com/watch?v=3dt4OGnU5sM",
        ),
        LessonExternalResource(
            lesson_id=python_lessons[3].id,
            title="Python Exception Handling Best Practices (Video)",
            url="https://www.youtube.com/watch?v=NIWwJbo-9_8",
        ),
        # Pandas course — YouTube + Official Docs
        LessonExternalResource(
            lesson_id=pandas_lessons[0].id,
            title="Complete Python Pandas Data Science Tutorial (Video)",
            url="https://www.youtube.com/watch?v=vmEHCJofslg",
        ),
        LessonExternalResource(
            lesson_id=pandas_lessons[0].id,
            title="Pandas 10 Minutes to Pandas",
            url="https://pandas.pydata.org/docs/user_guide/10min.html",
        ),
        LessonExternalResource(
            lesson_id=pandas_lessons[1].id,
            title="Data Cleaning in Pandas Walkthrough (Video)",
            url="https://www.youtube.com/watch?v=bDhvCp3_lYw",
        ),
        LessonExternalResource(
            lesson_id=pandas_lessons[2].id,
            title="Pandas GroupBy and Aggregations Deep Dive (Video)",
            url="https://www.youtube.com/watch?v=txMdrV1Ut64",
        ),
        LessonExternalResource(
            lesson_id=pandas_lessons[2].id,
            title="Pandas GroupBy: Split-Apply-Combine",
            url="https://pandas.pydata.org/docs/user_guide/groupby.html",
        ),
        # FastAPI course — YouTube + Official Docs
        LessonExternalResource(
            lesson_id=fastapi_lessons[0].id,
            title="FastAPI Full Course for Python Backend Developers (Video)",
            url="https://www.youtube.com/watch?v=0sOvCWFmrtA",
        ),
        LessonExternalResource(
            lesson_id=fastapi_lessons[0].id,
            title="FastAPI Bigger Applications Guide",
            url="https://fastapi.tiangolo.com/tutorial/bigger-applications/",
        ),
        LessonExternalResource(
            lesson_id=fastapi_lessons[1].id,
            title="SQLAlchemy 2.0 Async Tutorial (Video)",
            url="https://www.youtube.com/watch?v=2XoFP526904",
        ),
        LessonExternalResource(
            lesson_id=fastapi_lessons[1].id,
            title="SQLAlchemy 2.0 Asyncio Documentation",
            url="https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html",
        ),
        LessonExternalResource(
            lesson_id=fastapi_lessons[2].id,
            title="JWT Authentication & Refresh Tokens Explained (Video)",
            url="https://www.youtube.com/watch?v=7Q17ubqLfaM",
        ),
        # LLM & RAG course — YouTube + MDN Docs
        LessonExternalResource(
            lesson_id=rag_lessons[0].id,
            title="RAG From Scratch: Chunking & Indexing (Video)",
            url="https://www.youtube.com/watch?v=wd7TZ4w1mSw",
        ),
        LessonExternalResource(
            lesson_id=rag_lessons[1].id,
            title="Server-Sent Events (SSE) Crash Course (Video)",
            url="https://www.youtube.com/watch?v=4HlNv1qpZFY",
        ),
        LessonExternalResource(
            lesson_id=rag_lessons[1].id,
            title="MDN Server-Sent Events (SSE) Specification",
            url="https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events",
        ),
        # Draft & Archived courses — YouTube links
        LessonExternalResource(
            lesson_id=draft_lessons[0].id,
            title="Pytest & FastAPI Testing Tutorial (Video)",
            url="https://www.youtube.com/watch?v=cHYq1MRoyI0",
        ),
        LessonExternalResource(
            lesson_id=archived_lessons[0].id,
            title="Migrating from Flask to FastAPI (Video)",
            url="https://www.youtube.com/watch?v=tLKKmouUams",
        ),
    ]

    attached_files = [
        _md_file(
            python_lessons[0].id,
            "python-env-cheatsheet.md",
            """# Python Environment Quick Reference
- Create venv: `python -m venv .venv`
- Freeze dependencies: `pip freeze > requirements.txt`
- Run module as script: `python -m pytest`
""",
        ),
        _csv_file(
            pandas_lessons[0].id,
            "sample_sales_q1.csv",
            """order_id,region,revenue,order_date
1001,North,1250.50,2026-01-12
1002,South,840.00,2026-01-15
1003,North,430.25,2026-02-03
1004,West,1920.00,2026-02-19
1005,South,610.75,2026-03-08
""",
        ),
        _md_file(
            fastapi_lessons[2].id,
            "jwt-security-checklist.md",
            """# JWT & Cookie Security Checklist
1. Keep access token expiry short (15–60 minutes).
2. Store refresh tokens only in `HttpOnly` cookies, never `localStorage`.
3. Rotate refresh tokens on every `/api/auth/refresh` call and revoke reused tokens.
""",
        ),
        _md_file(
            rag_lessons[1].id,
            "sse-grounding-notes.md",
            """# Grounded Streaming Checklist
- Always send `Cache-Control: no-cache` and `X-Accel-Buffering: no`.
- Terminate streams with `data: [DONE]\n\n`.
- Cap injected lesson context at 100,000 characters to avoid prompt overflow.
""",
        ),
    ]

    db.add_all([*external_links, *attached_files])
    await db.flush()
    print(f"  Created {len(external_links)} external links (including YouTube videos) and {len(attached_files)} downloadable files.")

    # ── 5. Learner Bookmarks ───────────────────────────────────────────────────
    bookmarks = [
        LessonBookmark(user_id=learners[0].id, lesson_id=python_lessons[3].id),
        LessonBookmark(user_id=learners[0].id, lesson_id=fastapi_lessons[2].id),
        LessonBookmark(user_id=learners[1].id, lesson_id=python_lessons[1].id),
        LessonBookmark(user_id=learners[3].id, lesson_id=pandas_lessons[2].id),
    ]
    db.add_all(bookmarks)
    await db.flush()

    # ── 6. Enrollments & Lesson Completions ────────────────────────────────────
    # Learner 1: Completed Python course, actively taking FastAPI (2/3 done)
    e1_python = Enrollment(
        learner_id=learners[0].id,
        course_id=course_python.id,
        progress=ProgressStatus.completed,
        enrolled_at=_now(28),
        last_activity_at=_now(4),
        completed_at=_now(4),
        alert_dismissed=False,
    )
    e1_fastapi = Enrollment(
        learner_id=learners[0].id,
        course_id=course_fastapi.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(10),
        last_activity_at=_now(1),
        alert_dismissed=False,
    )

    # Learner 2: In-progress on Python (2/4) & RAG (1/2)
    e2_python = Enrollment(
        learner_id=learners[1].id,
        course_id=course_python.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(16),
        last_activity_at=_now(2),
        alert_dismissed=False,
    )
    e2_rag = Enrollment(
        learner_id=learners[1].id,
        course_id=course_rag.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(7),
        last_activity_at=_now(1),
        alert_dismissed=False,
    )

    # Learner 3: Enrolled 21 days ago with 0 activity -> triggers 14-day inactivity alert!
    e3_python = Enrollment(
        learner_id=learners[2].id,
        course_id=course_python.id,
        progress=ProgressStatus.not_started,
        enrolled_at=_now(21),
        last_activity_at=None,
        alert_dismissed=False,
    )

    # Learner 4: Completed 1 Pandas lesson 18 days ago, idle since -> triggers inactivity alert!
    e4_pandas = Enrollment(
        learner_id=learners[3].id,
        course_id=course_pandas.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(22),
        last_activity_at=_now(18),
        alert_dismissed=False,
    )

    # Learner 5: Actively studying Pandas (2/3) and FastAPI (1/3)
    e5_pandas = Enrollment(
        learner_id=learners[4].id,
        course_id=course_pandas.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(12),
        last_activity_at=_now(1),
        alert_dismissed=False,
    )
    e5_fastapi = Enrollment(
        learner_id=learners[4].id,
        course_id=course_fastapi.id,
        progress=ProgressStatus.in_progress,
        enrolled_at=_now(6),
        last_activity_at=_now(2),
        alert_dismissed=False,
    )

    # Learner 6: Newly enrolled in RAG (not_started, recent -> no alert)
    e6_rag = Enrollment(
        learner_id=learners[5].id,
        course_id=course_rag.id,
        progress=ProgressStatus.not_started,
        enrolled_at=_now(2),
        last_activity_at=None,
        alert_dismissed=False,
    )

    enrollments = [
        e1_python,
        e1_fastapi,
        e2_python,
        e2_rag,
        e3_python,
        e4_pandas,
        e5_pandas,
        e5_fastapi,
        e6_rag,
    ]
    db.add_all(enrollments)
    await db.flush()

    completions = [
        # Learner 1: all 4 Python lessons
        *[
            LessonCompletion(
                enrollment_id=e1_python.id,
                lesson_id=lesson.id,
                completed_at=_now(4 + idx),
            )
            for idx, lesson in enumerate(reversed(python_lessons))
        ],
        # Learner 1: first 2 FastAPI lessons
        LessonCompletion(enrollment_id=e1_fastapi.id, lesson_id=fastapi_lessons[0].id, completed_at=_now(3)),
        LessonCompletion(enrollment_id=e1_fastapi.id, lesson_id=fastapi_lessons[1].id, completed_at=_now(1)),
        # Learner 2: first 2 Python lessons + first RAG lesson
        LessonCompletion(enrollment_id=e2_python.id, lesson_id=python_lessons[0].id, completed_at=_now(6)),
        LessonCompletion(enrollment_id=e2_python.id, lesson_id=python_lessons[1].id, completed_at=_now(2)),
        LessonCompletion(enrollment_id=e2_rag.id, lesson_id=rag_lessons[0].id, completed_at=_now(1)),
        # Learner 4: first Pandas lesson (18 days ago)
        LessonCompletion(enrollment_id=e4_pandas.id, lesson_id=pandas_lessons[0].id, completed_at=_now(18)),
        # Learner 5: first 2 Pandas lessons + first FastAPI lesson
        LessonCompletion(enrollment_id=e5_pandas.id, lesson_id=pandas_lessons[0].id, completed_at=_now(5)),
        LessonCompletion(enrollment_id=e5_pandas.id, lesson_id=pandas_lessons[1].id, completed_at=_now(1)),
        LessonCompletion(enrollment_id=e5_fastapi.id, lesson_id=fastapi_lessons[0].id, completed_at=_now(2)),
    ]
    db.add_all(completions)
    await db.flush()
    print(f"  Created {len(enrollments)} enrollments and {len(completions)} lesson completions.")

    # ── 7. Discussion Threads & Nested Replies ─────────────────────────────────
    thread_welcome = DiscussionThread(
        course_id=course_python.id,
        lesson_id=None,
        created_by=instructor1.id,
        title="Welcome & Study Tips for Python Foundations",
    )
    thread_venv = DiscussionThread(
        course_id=course_python.id,
        lesson_id=python_lessons[0].id,
        created_by=learners[1].id,
        title="PowerShell execution policy blocks Activate.ps1 on Windows",
    )
    thread_fastapi = DiscussionThread(
        course_id=course_fastapi.id,
        lesson_id=fastapi_lessons[2].id,
        created_by=learners[0].id,
        title="Why use SameSite=None in production but Lax locally?",
    )
    db.add_all([thread_welcome, thread_venv, thread_fastapi])
    await db.flush()

    p1 = DiscussionPost(
        thread_id=thread_welcome.id,
        author_id=instructor1.id,
        content="Welcome! Watch the embedded lesson videos, download the Markdown cheat sheets, and try the practice checklists.",
    )
    p2 = DiscussionPost(
        thread_id=thread_venv.id,
        author_id=learners[1].id,
        content="Running `.venv\Scripts\Activate.ps1` gives a script execution error on Windows 11. How should I fix it?",
    )
    p3 = DiscussionPost(
        thread_id=thread_fastapi.id,
        author_id=learners[0].id,
        content="In local dev both frontend and backend are on localhost, so Lax works, right?",
    )
    db.add_all([p1, p2, p3])
    await db.flush()

    # Nested 1-level replies
    replies = [
        DiscussionPost(
            thread_id=thread_venv.id,
            author_id=instructor1.id,
            parent_post_id=p2.id,
            content="Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once in PowerShell, or activate via Command Prompt (`activate.bat`).",
        ),
        DiscussionPost(
            thread_id=thread_fastapi.id,
            author_id=instructor2.id,
            parent_post_id=p3.id,
            content="Exactly! When Vercel (HTTPS) calls Render (HTTPS) cross-origin, browsers require `SameSite=None; Secure` to send the refresh cookie.",
        ),
    ]
    db.add_all(replies)
    await db.flush()
    print("  Created discussion threads and nested replies.")

    # ── 8. Audit Activity Log Entries ──────────────────────────────────────────
    logs = [
        ActivityLog(
            actor_id=instructor1.id,
            course_id=course_python.id,
            event_type=LogEventType.course_published,
            description=f"Published course '{course_python.title}'",
            extra_data=json.dumps({"old_status": "draft", "new_status": "published"}),
            created_at=_now(30),
        ),
        ActivityLog(
            actor_id=instructor2.id,
            course_id=course_fastapi.id,
            event_type=LogEventType.course_published,
            description=f"Published course '{course_fastapi.title}'",
            extra_data=json.dumps({"old_status": "draft", "new_status": "published"}),
            created_at=_now(14),
        ),
        ActivityLog(
            actor_id=learners[0].id,
            course_id=course_python.id,
            event_type=LogEventType.progress_updated,
            description=f"{learners[0].full_name} completed '{course_python.title}'",
            extra_data=json.dumps({"progress": "completed"}),
            created_at=_now(4),
        ),
        ActivityLog(
            actor_id=learners[0].id,
            course_id=course_fastapi.id,
            event_type=LogEventType.enrollment_created,
            description=f"{learners[0].full_name} enrolled in '{course_fastapi.title}'",
            created_at=_now(10),
        ),
        ActivityLog(
            actor_id=learners[1].id,
            course_id=course_rag.id,
            event_type=LogEventType.thread_created,
            description=f"New discussion thread created in '{course_python.title}'",
            created_at=_now(2),
        ),
    ]
    db.add_all(logs)
    await db.commit()
    print("Seed complete!")


async def main() -> None:
    await create_all_tables()
    async with AsyncSessionLocal() as db:
        result = await db.execute(text("SELECT COUNT(*) FROM users"))
        count = result.scalar_one()
        if count > 0:
            print(f"Database already has {count} users — skipping seed.")
            return
        await seed(db)


if __name__ == "__main__":
    asyncio.run(main())