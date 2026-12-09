# Project Submission — Busy Learner LMS

## 1. Repository & Live Application Links

- **GitHub Repository:** https://github.com/veds22/busy-learner
- **Live Frontend (Vercel):** `[Add your deployed Vercel URL here, e.g., https://busy-learner.vercel.app]`
- **Live Backend API (Render):** `[Add your deployed Render URL here, e.g., https://busy-learner-api.onrender.com]`
- **Interactive API Docs (Swagger):** `[Add your Render URL + /docs, e.g., https://busy-learner-api.onrender.com/docs]`

---

## 2. Demo Login Credentials

Run `python seed.py` in `backend/` to populate the database with these ready-to-use accounts:

| Role | Name | Email | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Instructor** | Alice Instructor | `alice@example.com` | `password123` | Owns 2 published courses (*Python for Beginners*, *Data Analysis with Pandas*) |
| **Instructor** | Bob Instructor | `bob@example.com` | `password123` | Owns 1 draft course (*Advanced FastAPI Patterns*) |
| **Learner** | Learner 1 | `learner1@example.com` | `password123` | Enrolled in courses with sample lesson completions and discussions |
| **Learner** | Learner 2 | `learner2@example.com` | `password123` | Additional learner account for testing enrollments & inactivity alerts |

---

## 3. Technology Stack Used

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, TanStack Query, Zustand, Recharts, `react-markdown`, Axios
- **Backend:** Python 3.11+, FastAPI, Async SQLAlchemy 2.0 (`asyncpg`), Pydantic v2, `python-jose` (JWT), `bcrypt`
- **Database:** PostgreSQL 16 (Docker locally, Supabase in production)
- **AI Assistant:** LangChain (`langchain-google-genai`, `langchain-openai`, `langchain-anthropic`, `langchain-groq`) streaming over Server-Sent Events (SSE)
- **Testing:** `pytest` + `httpx` (`AsyncClient`) covering auth refresh, course status rules, enrollment management, lesson resources, bookmarks, discussions, activity logs, and AI access
- **Hosting:** Vercel (Frontend), Render (Backend), Supabase (PostgreSQL)

---

## 4. Self-Assessment Against the 10 Project Goals

| # | Project Goal | Status | How It Was Met |
| :--- | :--- | :--- | :--- |
| 1 | **Role-Based Auth & Access Control** | Complete | Implemented `/api/auth/register`, `/login`, `/refresh`, `/logout`, and `/me` with `bcrypt` hashing, JWT access tokens, rotating HttpOnly refresh cookies (`refresh_sessions` table), and FastAPI role guards (`require_instructor`, `require_learner`). |
| 2 | **Course Lifecycle State Machine** | Complete | Enforced `draft -> published -> archived -> draft` in `CourseStatus.can_transition_to()` and `course_service.py`, blocking publishing if a course has 0 lessons and preventing deletion of published courses. |
| 3 | **Structured Lesson & Resource Management** | Complete | Built full lesson CRUD with automatic position compaction on reorder/delete, lesson file uploads (`lesson_resources`, up to 20 MB), and external links (`lesson_external_resources`). |
| 4 | **Course Discovery & Filtering** | Complete | Created paginated discovery endpoints and UI filters by search text, category, and enrollment state. |
| 5 | **Single & Bulk Learner Enrollment** | Complete | Added learner self-enrollment, instructor single/bulk enrollment by email (`/api/enrollments/bulk`), cohort listing, and learner removal. |
| 6 | **Lesson Completion & Progress State Machine** | Complete | Tracked individual completions in `lesson_completions` and enforced forward-only `not_started -> in_progress -> completed` transitions on `enrollments`. |
| 7 | **Learner Bookmarks & Personal Dashboard** | Complete | Added per-user lesson bookmarks (`lesson_bookmarks`) and role-specific dashboards showing progress cards and Recharts weekly completion charts. |
| 8 | **On-Query Inactivity Alerts** | Complete | Computed 14-day inactivity alerts directly in SQL queries without background workers, with dismiss support and automatic reset on new lesson completions. |
| 9 | **Discussions & Append-Only Audit Log** | Complete | Implemented course/lesson discussion threads with 1-level nested replies, learner soft-delete vs. instructor hard-delete, and an append-only `activity_log` table. |
| 10 | **Streaming AI Study Assistant & Reporting** | Complete | Built `/api/ai/ask` using LangChain `astream()` + SSE for course recommendations and lesson-grounded Q&A (reading lesson Markdown and `.md` attachments), plus instructor stats and CSV export. |

---

## 5. Time Spent

- **Total Time Spent:** ~18.5 hours across 5 sessions
  - **Session 1 (3.5 hrs):** Project setup, database models, async SQLAlchemy config, JWT + refresh-session auth
  - **Session 2 (4.0 hrs):** Course state machine, lesson CRUD, position compaction, file/link resources
  - **Session 3 (3.5 hrs):** Enrollments, bulk enrollment, lesson completions, CSV export, bookmarks
  - **Session 4 (4.0 hrs):** Dashboards, Recharts analytics, 14-day inactivity alerts, discussions, activity log
  - **Session 5 (3.5 hrs):** LangChain SSE AI assistant, frontend landing page & polish, pytest suite, deployment

---

## 6. Brief Closing Questions

1. **What part of the project are you most proud of?**
   Keeping the business rules clean and reliable on the backend—specifically the course/progress state machines, the automatic lesson position compaction, and the streaming AI Q&A widget that grounds answers directly in a lesson's Markdown notes and attached `.md` files.

2. **What was the trickiest bug or challenge you solved?**
   Handling authentication smoothly across page reloads without storing long-lived tokens in `localStorage`. Combining an in-memory access token with an HttpOnly refresh cookie (`refresh_sessions` table with token rotation) and an Axios response interceptor solved silent token refreshes cleanly.

3. **What would you improve next if you had more time?**
   Replace startup `create_all()` with proper Alembic migrations, move binary file uploads from PostgreSQL `BYTEA` (`lesson_resources`) to object storage (such as Supabase Storage or S3), and add rate limiting on `/api/ai/ask`.
