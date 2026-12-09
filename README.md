# Busy Learner — Learning Management System (LMS)

## Overview

**Busy Learner** is a full-stack Learning Management System (LMS) built for Assignment 05. It helps instructors create and manage structured courses, and helps learners discover courses, study lessons, ask questions, and track their learning progress over time.

## Production Links

- **Live application:** [busy-learner.vercel.app](https://busy-learner.vercel.app)
- **Backend API:** [linksnip-api.onrender.com](https://linksnip-api.onrender.com)
- **Interactive API docs:** [Swagger](https://linksnip-api.onrender.com/docs)

---

## Real-World Business Scenario

Small training academies, bootcamps, and internal company learning teams often outgrow spreadsheets and shared Google Drive folders. Instructors struggle to keep lesson materials organized, track which learners have fallen behind, or manage course availability without accidentally breaking active classes. Meanwhile, learners lack a single place to see their progress, revisit saved lessons, ask quick questions when stuck, and stay motivated.

**Busy Learner** solves this problem with a lightweight, role-based LMS where:
- **Instructors** can draft courses, organize lessons and downloadable resources, publish when ready, enroll learners individually or in bulk, monitor completion analytics, and moderate discussions.
- **Learners** can browse published courses, enroll with one click, read Markdown lessons, download attachments, bookmark key lessons, track completion progress, receive inactivity nudges, and get instant help from a streaming AI study assistant.

---

## 10 Goals the Application Must Meet

1. **Role-Based Authentication & Access Control:** Support `instructor` and `learner` accounts with secure password hashing, short-lived JWT access tokens, rotating HttpOnly refresh cookies, and server-side route protection.
2. **Course Lifecycle State Machine:** Enforce valid course status transitions (`draft -> published -> archived -> draft`), requiring at least one lesson before a course can be published.
3. **Structured Lesson & Resource Management:** Allow instructors to create, edit, reorder, and delete lessons (with automatic position compaction), attach downloadable files (up to 20 MB), and link external resources.
4. **Course Discovery & Filtering:** Provide a paginated course catalog with keyword search, category filtering, and enrollment status visibility.
5. **Single & Bulk Learner Enrollment:** Let learners self-enroll in published courses and let instructors enroll individual learners or bulk-enroll cohorts by email, as well as view or remove enrolled learners.
6. **Lesson Completion & Progress State Machine:** Track per-lesson completions and automatically advance enrollment status (`not_started -> in_progress -> completed`) without allowing invalid backwards transitions.
7. **Learner Bookmarks & Personal Dashboard:** Let learners bookmark lessons for quick review and view their enrolled courses, overall progress, and weekly completion charts.
8. **On-Query Inactivity Alerts:** Automatically flag incomplete enrollments with no activity for 14+ days without background cron jobs, allowing learners to dismiss alerts and automatically resetting the alert if they re-engage and go idle again.
9. **Course & Lesson Discussions + Audit Log:** Support course- and lesson-level discussion threads with one-level nested replies, soft/hard deletion rules, and an append-only `activity_log` capturing key system events.
10. **Streaming AI Study Assistant & Reporting:** Provide a learner-facing AI Q&A assistant (using Server-Sent Events) that recommends published courses or answers questions grounded in lesson notes and Markdown attachments, alongside instructor analytics and CSV exports.

---

## Time Budget & Technology Guidelines

- **Time Budget:** Planned for ~15–20 hours across 5 focused development sessions (Backend Core, Course & Lesson Management, Enrollments & Progress, Dashboards/Alerts/Discussions, and AI Q&A + Polish/Deployment).
- **Backend:** Python 3.11+, FastAPI, Async SQLAlchemy 2.0 (`asyncpg`), Pydantic v2, JWT (`python-jose`), and `bcrypt`.
- **Database:** PostgreSQL (local Docker PostgreSQL 16 for development; Supabase PostgreSQL for production).
- **Frontend:** React 18, Vite, Tailwind CSS, React Router v6, TanStack Query, Zustand, Recharts, and `react-markdown`.
- **AI Integration:** LangChain (`astream`) with configurable provider/model via `.env` streamed over SSE (`text/event-stream`).

---

## AI Usage Policy

- AI tools may be used as a coding assistant to scaffold boilerplate, debug errors, suggest edge-case tests, and review code quality.
- Every AI-generated snippet must be reviewed, understood, and tested by the developer before committing.
- Architectural decisions, database schema rules, and security boundaries (such as server-side role guards and state machines) remain the responsibility of the developer.
- All significant AI prompts—including prompts that produced mistakes and how they were fixed—must be documented honestly in `docs/ai-prompts.md`.

---

## GitHub, Hosting & Submission Requirements

- **Source Control:** All application code, tests, and documentation must be pushed to a clean GitHub repository (`veds22/busy-learner`) with `.env` files excluded via `.gitignore`.
- **Hosting:**
  - **Frontend:** Deployed on Vercel (`VITE_API_BASE_URL` pointing to the live backend).
  - **Backend:** Deployed on Render as a Python Web Service (`uvicorn app.main:app`).
  - **Database:** Hosted on Supabase (managed PostgreSQL).
- **Required Deliverables in Repository:**
  - `README.md` (this assignment brief and setup overview)
  - `SUBMISSION.md` (live links, demo credentials, stack summary, 10-goal self-assessment, time log, and closing reflections)
  - `docs/architecture.md`, `docs/schema.md`, `docs/plan.md`, `docs/decisions.md`, and `docs/ai-prompts.md`

---

## Local Setup Quickstart

### 1. Backend
```bash
cd backend
cp .env.example .env          # Add your DATABASE_URL, SECRET_KEY, and AI_API_KEY
docker compose up -d          # Optional: start local PostgreSQL 16
uv sync                       # Or: pip install -r requirements.txt
uv run python seed.py         # Populate demo users, courses, lessons, and discussions
uv run uvicorn app.main:app --reload
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env.local    # Set VITE_API_BASE_URL=http://localhost:8000
npm install
npm run dev
```

## Project Structure

```text
busy-learner/
├── backend/       # FastAPI application, SQLAlchemy models, services, and pytest suite
├── frontend/      # React 18 + Vite + Tailwind CSS single-page application
├── docs/          # Architecture, schema, plan, decisions, and AI prompt logs
├── README.md      # Assignment brief and local setup guide
└── SUBMISSION.md  # Final submission checklist, demo credentials, and self-assessment
```
