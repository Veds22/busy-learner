# AI Prompts

Below is a log of the key AI prompts used while building **Busy Learner**, grouped by feature area, including what worked and what had to be corrected.

---

## 1. Designing Async SQLAlchemy Models & State Machines

### Prompt
> Create SQLAlchemy 2.0 async models for an LMS with `User` (instructor/learner), `Course` (draft/published/archived), `Lesson` (ordered by position), `Enrollment` (not_started/in_progress/completed), and `LessonCompletion`. Put state transition validation methods directly on the status enums so we can unit-test them without HTTP.

### What you got
Clean SQLAlchemy 2.0 `Mapped[...]` models with UUID primary keys, `Enum` columns, `UniqueConstraint` on `(learner_id, course_id)` and `(enrollment_id, lesson_id)`, and `can_transition_to()` helper methods on `CourseStatus` and `ProgressStatus`.

### What you corrected
Added `lazy="select"` explicitly across relationships (to avoid accidental async `MissingGreenlet` lazy-load errors in SQLAlchemy async sessions) and added `ondelete="CASCADE"` / `ondelete="SET NULL"` rules on foreign keys so deleting a course or user cleans up dependent rows properly.

---

## 2. FastAPI Router Ordering & Lesson Position Compaction

### Prompt
> Write FastAPI endpoints for course discovery (`GET /api/courses/`) and course CRUD (`GET /api/courses/{course_id}`), plus lesson reorder and delete endpoints that keep lesson `position` values sequential (1, 2, 3...) with no gaps.

### What you got
Two router modules (`discovery.py` and `courses.py`) and service functions for creating, reordering, and deleting lessons while shifting sibling positions.

### What you corrected
When registering routers in `backend/app/main.py`, `courses_router` was initially included before `discovery_router`, causing FastAPI to match `/api/courses/` or subpaths inconsistently. We reordered `app.include_router(discovery_router)` ahead of `app.include_router(courses_router)` and added a comment explaining the route precedence.

---

## 3. Silent JWT Refresh with HttpOnly Cookies (Produced an Error — Fixed)

### Prompt
> Implement `/api/auth/login` and `/api/auth/refresh` in FastAPI using an HttpOnly cookie for the refresh token, and add an Axios interceptor in React that automatically refreshes the access token on a 401 response and retries the failed request.

### What you got
FastAPI cookie helpers (`set_cookie` with `httponly=True`) and an Axios response interceptor that caught `401` errors, called `/api/auth/refresh`, and retried the original request.

### What you corrected
**What went wrong:** The generated Axios interceptor retried *every* `401` response—including when `/api/auth/login` failed with wrong credentials or when `/api/auth/refresh` itself returned `401`—causing an infinite retry loop in the browser. Also, the cookie used `samesite="lax"`, which blocked cross-site cookies between Vercel (frontend) and Render (backend) in production.
**How it was fixed:** Updated `frontend/src/api/axios.js` to skip refresh retries on `/auth/login`, `/auth/register`, and `/auth/refresh` (and flagged retried requests with `_retry = true`), and updated `_set_refresh_cookie` in `backend/app/routers/auth.py` to set `secure=True` and `samesite="none"` whenever `FRONTEND_URL` starts with `https://`.

---

## 4. Streaming AI Study Assistant with LangChain & SSE

### Prompt
> Build an async FastAPI endpoint `POST /api/ai/ask` that uses LangChain `astream()` to stream responses as Server-Sent Events (`data: <chunk>

` and `data: [DONE]

`). Support two modes: `recommend` (using all published courses as context) and `lesson_qa` (using a lesson's Markdown content and attached `.md` files).

### What you got
A `StreamingResponse` endpoint in `backend/app/routers/ai.py` and a multi-provider `_build_llm()` factory in `backend/app/services/ai_service.py` supporting Gemini, OpenAI, Anthropic, Groq, and Ollama via environment variables.

### What you corrected
1. Added `"Cache-Control": "no-cache"` and `"X-Accel-Buffering": "no"` response headers so Render's reverse proxy flushes SSE chunks immediately instead of buffering until the stream ends.
2. Escaped newlines inside SSE chunks (`chunk.replace("
", "\n")`) so multi-line Markdown responses do not break SSE `data:` framing on the frontend.
3. Added a `_MAX_LESSON_CONTEXT_CHARS = 100_000` cap when loading attached `.md` files from `lesson_resources` so oversized files cannot overflow the prompt context.

---

## 5. Pytest Integration Tests for Role Guards & State Machines

### Prompt
> Write async `pytest` tests using `httpx.AsyncClient` to verify that learners get `403` on instructor-only routes, courses cannot be published with zero lessons, and soft-deleted discussion posts hide their content while preserving replies.

### What you got
Test files under `backend/tests/` (`test_course_status.py`, `test_discussion_access.py`, `test_ai_access.py`, `test_auth_refresh.py`) covering success and failure status codes.

### What you corrected
Configured dependency overrides cleanly between tests so database sessions rolled back properly and test users did not collide on unique email constraints across test modules.
