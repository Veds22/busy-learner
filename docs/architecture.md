# Architecture

## What are the moving pieces, and how do they talk to each other?

Busy Learner is split into three main layers that communicate over standard HTTPS and PostgreSQL connections:

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser (React 18 + Vite + Tailwind CSS)                       │
│  • TanStack Query (server state & caching)                      │
│  • Zustand (in-memory auth token, alerts, AI chat history)      │
│  • Recharts (weekly completions & enrollment charts)            │
│  • EventSource / Fetch stream reader (SSE AI responses)         │
│  Deployed → Vercel                                              │
└─────────────────────────┬───────────────────────────────────────┘
                          │  HTTPS (JSON REST + SSE stream)
                          │  Bearer JWT + HttpOnly refresh cookie
┌─────────────────────────▼───────────────────────────────────────┐
│  Backend API (FastAPI on Python 3.11+)                          │
│  • Routers (thin HTTP layer under /api/*)                       │
│  • Services (business rules, state machines, CSV, AI streaming) │
│  • Dependencies (JWT auth, role guards, async DB session)       │
│  • LangChain LLM factory (streams tokens via astream())         │
│  Deployed → Render                                              │
└───────────┬─────────────────────────────────────┬───────────────┘
            │ asyncpg (SQLAlchemy 2.0 async)      │ HTTPS (LLM API)
┌───────────▼───────────────────────┐   ┌─────────▼───────────────┐
│  PostgreSQL 16                    │   │  AI Provider            │
│  12 tables (users, courses,       │   │  Gemini (default) or    │
│  lessons, resources, bookmarks,   │   │  OpenAI / Anthropic /   │
│  enrollments, completions,        │   │  Groq / Ollama via env  │
│  discussions, activity_log, etc.) │   └─────────────────────────┘
│  Deployed → Supabase              │
└───────────────────────────────────┘
```

- **Frontend (`frontend/`):** A React Single Page Application (SPA) built with Vite. It uses Axios (`src/api/axios.js`) to attach the JWT `Authorization: Bearer <token>` header to requests and automatically calls `POST /api/auth/refresh` using HttpOnly cookies if an access token expires.
- **Backend (`backend/`):** A FastAPI server organized into `routers/`, `services/`, `schemas/`, `models/`, and `dependencies/`. Routers validate HTTP input with Pydantic v2 and delegate business logic to service modules.
- **Database (PostgreSQL):** Stores all application state across 12 relational tables using UUID primary keys and timezone-aware timestamps.
- **External AI Provider:** Connected through LangChain in `backend/app/services/ai_service.py`. It streams response chunks back to the FastAPI router, which forwards them to the browser as Server-Sent Events (`text/event-stream`).

---

## Where does each piece run?

| Component | Local Development | Production Hosting | Notes |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vite dev server (`localhost:5173`) | **Vercel** | Static SPA build (`npm run build`) |
| **Backend** | Uvicorn (`localhost:8000`) | **Render** | Python Web Service (`uvicorn app.main:app`) with `X-Accel-Buffering: no` for SSE |
| **Database** | Docker `postgres:16` (`localhost:5432`) | **Supabase** | Managed PostgreSQL with `pool_pre_ping=True` to prevent idle connection drops |
| **AI Model** | Cloud API (or local Ollama) | **Google Gemini API** | Configured via `AI_PROVIDER` and `AI_MODEL` environment variables |

---

## What is the request path for one representative user action, end to end?

**Example: A learner marks a lesson as complete (`POST /api/enrollments/{enrollment_id}/complete-lesson`)**

1. **Browser UI (`LessonPage.jsx`):** The learner clicks **"Mark as Complete"** while viewing a lesson.
2. **API Client (`frontend/src/api/enrollments.js`):** Axios sends `POST /api/enrollments/{id}/complete-lesson` with `{ "lesson_id": "<uuid>" }` and the `Authorization: Bearer <access_token>` header.
3. **Auth & Role Guard (`backend/app/dependencies/auth.py`):** FastAPI runs `get_current_user`, decodes the JWT, loads the `User` record from PostgreSQL, and verifies the user is active.
4. **Router (`backend/app/routers/enrollments.py`):** Validates the request body with `MarkLessonCompleteRequest` and calls `enrollment_service.mark_lesson_complete()`.
5. **Service & State Machine (`backend/app/services/enrollment_service.py`):**
   - Verifies the enrollment belongs to the current learner and the lesson belongs to that course.
   - Inserts a row into `lesson_completions` (ignoring duplicates safely).
   - Updates `enrollment.last_activity_at = now()` and resets `enrollment.alert_dismissed = False` so future inactivity detection works cleanly.
   - Counts total lessons in the course vs. completed lessons for this enrollment:
     - If `progress == "not_started"`, transitions it to `"in_progress"`.
     - If all lessons are now completed, transitions `progress` to `"completed"` and sets `completed_at = now()`.
   - Writes an entry (`progress_updated`) to the append-only `activity_log` table.
6. **Database Commit & Response:** SQLAlchemy commits the transaction and returns the updated `CourseProgressOut` JSON (`completed_count`, `total_lessons`, `percent`, `progress`).
7. **Frontend Cache Refresh:** TanStack Query invalidates the course progress and dashboard queries, updating the progress bar and completion badge on screen immediately.

---

## What did you decide *not* to build, and why?

- **Background Workers / Cron Jobs (Celery, RQ, Redis):** Running separate worker processes on free-tier hosting adds cost, complexity, and failure points. Instead, 14-day inactivity alerts and dashboard metrics are computed directly via SQL queries when requested.
- **Alembic Migration History:** For a greenfield project with a fast-moving schema, `Base.metadata.create_all` during FastAPI's startup lifespan kept setup simple for both local Docker and Supabase.
- **Rich Video Streaming / Transcoding:** Video hosting requires heavy bandwidth and storage infrastructure. Focusing on Markdown lessons, downloadable file attachments, and external resource links kept the app fast, searchable, and easy for the AI Q&A assistant to read.
- **Multi-Level Nested Forum Trees:** Deeply nested Reddit-style comment threads complicate both SQL queries and mobile UI layouts. Restricting replies to one level (`parent_post_id` pointing to a top-level post) keeps discussions easy to follow.
- **Email / Push Notifications:** Integrating an SMTP provider and managing email deliverability was out of scope; in-app inactivity alerts on the dashboard and `/alerts` page solve the user need without external email dependencies.
