# Decisions

## Decision 1 — Authentication Token Storage & Refresh Strategy

- **Chose:** Short-lived JWT access tokens kept in memory (Zustand store) paired with an HttpOnly, `SameSite` refresh cookie backed by a `refresh_sessions` database table with token rotation on every refresh.
- **Rejected:** Storing a long-lived JWT in browser `localStorage`.
- **Why:** Tokens in `localStorage` are vulnerable to XSS attacks, and stateless long-lived JWTs cannot be revoked if a user logs out or changes devices. Using an HttpOnly cookie for `/api/auth/refresh` keeps the refresh credential invisible to JavaScript while letting Axios silently refresh expired access tokens.

## Decision 2 — On-Query Inactivity Alerts vs. Background Workers

- **Chose:** Compute 14-day inactivity alerts dynamically in SQL (`alert_service.py`) whenever a learner loads their dashboard or alerts page, using `enrollments.last_activity_at`, `enrollments.enrolled_at`, and `enrollments.alert_dismissed`.
- **Rejected:** Scheduled background cron jobs or a Celery/Redis worker queue that generates notification rows every night.
- **Why:** Free-tier hosting (Render + Supabase) penalizes extra worker processes, and background jobs can drift or duplicate alerts. Computing alerts on-query requires zero extra infrastructure, is always up to date, and automatically clears/resets when a learner completes a lesson.

## Decision 3 — Multi-Provider AI Q&A via LangChain & SSE Streaming

- **Chose:** Built `/api/ai/ask` using LangChain's chat model abstraction (`_build_llm()` driven by `AI_PROVIDER` and `AI_MODEL` in `.env`) and streamed tokens to the frontend using Server-Sent Events (`StreamingResponse` with `text/event-stream`).
- **Rejected:** Hardcoding a single vendor SDK with a blocking JSON response, or omitting AI features completely.
- **Why:** Streaming tokens via SSE makes answers feel immediate even when reading long lesson notes, and LangChain lets us switch between Gemini, OpenAI, Anthropic, Groq, or local Ollama via `.env` without touching application code.
- **Later reversed:** Early in Session 1–2, we initially removed Gemini integration and planned to skip AI features (`No AI features — Gemini integration removed; AI widget is TBD` in early architecture notes) to focus on core LMS stability. Once the core LMS finished on schedule in Session 4, we reversed that decision in Session 5 and built the LangChain SSE study assistant for learners.

## Decision 4 — Storing Lesson File Attachments in PostgreSQL (`BYTEA`)

- **Chose:** Stored uploaded lesson files (up to 20 MB, validated by extension/MIME type) in a `lesson_resources` table (`LargeBinary` column) served via `GET /api/courses/{course_id}/lessons/{lesson_id}/resources/{resource_id}/download`.
- **Rejected:** Integrating AWS S3 or Supabase Storage buckets with pre-signed URLs.
- **Why:** Keeping file bytes in PostgreSQL eliminated third-party storage credentials, bucket CORS configuration, and orphaned files when a lesson or course is deleted (`ON DELETE CASCADE`), and also let the AI assistant read `.md` attachments directly from the database.

## Decision 5 — Database Schema Creation (`create_all`) vs. Alembic Migrations

- **Chose:** Used SQLAlchemy's `Base.metadata.create_all` inside FastAPI's startup lifespan (`backend/app/database.py`) to initialize tables automatically.
- **Rejected:** Setting up and maintaining Alembic migration scripts from day one.
- **Why:** During rapid single-developer iteration across 5 sessions, `create_all` avoided migration conflicts when refining columns and relationships, letting anyone spin up a fresh local Docker or Supabase database immediately.

## Decision 6 — Single-Level Discussion Replies with Role-Based Deletion

- **Chose:** Allowed one level of reply nesting (`parent_post_id` referencing a top-level post) and split deletion behavior by role: learners soft-delete their own posts (`deleted_at` timestamp, shown as deleted placeholder so replies keep context), while instructors can hard-delete posts in their courses.
- **Rejected:** Unlimited nested comment trees or allowing learners to hard-delete posts that already have replies.
- **Why:** One-level nesting is simple to query and render cleanly on mobile screens, and soft-deleting learner posts prevents broken reply threads when a learner removes a question that others have already answered.
