# Plan

## How did you break the work into sessions?

The project was divided into **5 focused build sessions**, each ending with working, testable code:

1. **Session 1 — Foundation & Authentication:** Set up the FastAPI backend, React + Vite frontend, PostgreSQL Docker environment, core SQLAlchemy models, password hashing, JWT access tokens, rotating HttpOnly refresh cookies, and role guards (`instructor` vs. `learner`).
2. **Session 2 — Courses, Lessons & Resources:** Built course CRUD, the `draft -> published -> archived -> draft` state machine, lesson ordering with automatic position compaction, file attachments (`lesson_resources`), external links (`lesson_external_resources`), and the instructor course/lesson editor UI.
3. **Session 3 — Enrollments, Progress & Bookmarks:** Built learner self-enrollment, instructor single and bulk cohort enrollment, lesson completion tracking, automatic progress status transitions, lesson bookmarks, and CSV progress exports.
4. **Session 4 — Dashboards, Alerts, Discussions & Audit Log:** Built role-based dashboards with Recharts visualizations, on-query 14-day inactivity alerts, course/lesson discussion threads with nested replies, and the append-only `activity_log`.
5. **Session 5 — AI Study Assistant, Landing Page, Tests & Deployment:** Added the streaming LangChain AI assistant (`/api/ai/ask` via SSE), built the public landing page and floating learner AI widget, wrote the `pytest` integration suite, created `seed.py`, and deployed to Vercel, Render, and Supabase.

---

## What order did you build in, and why that order?

We built **bottom-up by dependency layer**:

1. **Auth & Users first:** Every other feature depends on knowing *who* is making the request and whether they are an `instructor` or `learner`.
2. **Courses & Lessons second:** Learners cannot enroll in or complete anything until courses and lessons exist and can be published.
3. **Enrollments & Completions third:** Progress tracking, dashboards, and inactivity alerts all read from `enrollments` and `lesson_completions`.
4. **Analytics, Alerts & Discussions fourth:** Once real enrollment and completion data flowed through the system, dashboards, inactivity queries, and course discussions had real data to display and validate against.
5. **AI Assistant & UI Polish last:** The AI Q&A feature depends on published courses and lesson Markdown content already being in place, so adding it last allowed it to plug cleanly into existing models without blocking core LMS features.

---

## What did you estimate versus what it actually took?

| Session / Area | Estimated Time | Actual Time | Notes |
| :--- | :--- | :--- | :--- |
| Session 1: Setup & Auth (JWT + Refresh Cookies) | 3.0 hrs | 3.5 hrs | Adding HttpOnly refresh cookie rotation (`refresh_sessions`) took a bit longer than plain bearer tokens, but made auth much safer. |
| Session 2: Courses, Lessons & File Resources | 3.5 hrs | 4.0 hrs | Compacting lesson positions cleanly on delete/reorder and adding file/link resource managers took extra care. |
| Session 3: Enrollments, Progress & Bookmarks | 3.0 hrs | 3.5 hrs | Bulk enrollment error reporting per email and CSV export formatting needed extra validation. |
| Session 4: Dashboards, Alerts & Discussions | 3.5 hrs | 4.0 hrs | Getting 1-level nested replies, soft-delete visibility rules, and Recharts responsive sizing right took some iteration. |
| Session 5: AI Q&A (SSE), Tests & Deployment | 3.0 hrs | 3.5 hrs | Debugging SSE streaming buffering on Render (`X-Accel-Buffering: no`) and CORS cookie settings across Vercel/Render took extra time. |
| **Total** | **16.0 hrs** | **18.5 hrs** | ~2.5 hours over estimate, mostly due to polishing edge cases and deployment cross-origin cookies. |

---

## What did you cut when you ran short?

- **Alembic Database Migrations:** Instead of maintaining migration scripts for every schema tweak during development, we relied on SQLAlchemy's `Base.metadata.create_all()` on startup (plus a small `ALTER TYPE ... ADD VALUE IF NOT EXISTS` helper for new log event enum values).
- **External Object Storage (S3 / Supabase Storage):** Rather than setting up signed upload URLs and bucket policies, we stored lesson attachments (capped at 20 MB) directly in PostgreSQL (`lesson_resources.data`).
- **Rate Limiting Middleware on `/api/ai/ask`:** Instead of building custom Redis-backed rate limiting in FastAPI, we restricted `/api/ai/ask` to authenticated learners (`require_learner`), capped conversation history and context size, and left infrastructure rate limiting to the hosting layer.
- **Rich Text WYSIWYG Editor:** We used clean Markdown textareas with `react-markdown` previewing rather than integrating a heavy rich-text editor library.
