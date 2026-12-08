# architecture.md — System Architecture

## High-Level Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Browser                                                         │
│  React + Vite + TailwindCSS                                      │
│  Zustand (auth + alert state)   Recharts (dashboard charts)      │
│  Deployed → Vercel                                               │
└─────────────────────────┬───────────────────────────────────────┘
                          │  HTTPS  (JSON REST)
┌─────────────────────────▼───────────────────────────────────────┐
│  FastAPI (Python 3.11)                                           │
│  Async SQLAlchemy 2.0 (asyncpg driver)                          │
│  JWT auth  ·  Pydantic v2 schemas  ·  passlib/bcrypt            │
│  Deployed → Render (free tier)                                   │
└─────────────────────────┬───────────────────────────────────────┘
                          │  asyncpg (connection pool)
┌─────────────────────────▼───────────────────────────────────────┐
│  PostgreSQL (Supabase free tier)                                 │
│  8 tables — users, courses, lessons, enrollments,               │
│  lesson_completions, activity_log,                              │
│  discussion_threads, discussion_posts                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## Backend Structure

```
backend/
├── app/
│   ├── config.py          # Pydantic Settings — reads .env
│   ├── database.py        # Async engine, session factory, Base, create_all_tables
│   ├── main.py            # FastAPI app, CORS, lifespan, router registration
│   ├── models/            # SQLAlchemy ORM models (one file per domain)
│   │   ├── user.py        # User, UserRole
│   │   ├── course.py      # Course, CourseStatus + transition logic
│   │   ├── lesson.py      # Lesson
│   │   ├── enrollment.py  # Enrollment, LessonCompletion, ProgressStatus
│   │   ├── activity_log.py# ActivityLog, LogEventType
│   │   └── discussion.py  # DiscussionThread, DiscussionPost
│   ├── schemas/           # Pydantic request/response models
│   │   ├── auth.py        # RegisterRequest, LoginRequest, TokenResponse, UserOut
│   │   └── course.py      # CourseCreate/Update/Out, LessonCreate/Update/Out, Paginated
│   ├── routers/           # FastAPI route handlers (thin — call services)
│   │   ├── auth.py        # /api/auth/*
│   │   └── courses.py     # /api/courses/* + /api/courses/{id}/lessons/*
│   ├── services/          # Business logic
│   │   ├── auth_service.py
│   │   ├── course_service.py
│   │   └── log_service.py
│   └── dependencies/      # FastAPI Depends: get_db, get_current_user, role guards
│       ├── auth.py        # get_current_user, require_instructor, require_learner
│       └── db.py          # get_db (async session)
├── requirements.txt
└── .env.example
```

---

## Frontend Structure

```
frontend/
├── src/
│   ├── api/           # Axios wrappers per domain (auth, courses, enrollments…)
│   ├── components/    # Reusable UI components grouped by domain
│   ├── pages/         # Page-level components (one per route)
│   │   ├── Dashboard.jsx
│   │   ├── Discover.jsx
│   │   ├── MyCourses.jsx
│   │   ├── LessonPlayer.jsx
│   │   ├── ManageCourses.jsx
│   │   ├── Discussion.jsx
│   │   ├── Stats.jsx
│   │   └── ActivityLog.jsx
│   ├── hooks/         # Custom React hooks (useAuth, useCourses)
│   ├── store/         # Zustand stores (authStore, alertStore)
│   └── utils/         # csvDownload, formatDate, roleGuard
├── index.html
├── vite.config.js
└── tailwind.config.js
```

---

## API Endpoints (Sessions 1–2)

### Auth  (`/api/auth`)
| Method | Path           | Auth    | Description              |
|--------|----------------|---------|--------------------------|
| POST   | /register      | —       | Create account, JWT back |
| POST   | /login         | —       | Credentials → JWT        |
| GET    | /me            | Bearer  | Current user info        |

### Courses  (`/api/courses`)
| Method | Path                                  | Role       | Description                   |
|--------|---------------------------------------|------------|-------------------------------|
| POST   | /                                     | instructor | Create course (draft)         |
| GET    | /                                     | any        | List/discover (paginated)     |
| GET    | /{id}                                 | any        | Course detail + counts        |
| PATCH  | /{id}                                 | instructor | Update title/desc/category    |
| PATCH  | /{id}/status                          | instructor | State machine transition      |
| DELETE | /{id}                                 | instructor | Delete draft/archived only    |
| POST   | /{id}/lessons                         | instructor | Add lesson                    |
| GET    | /{id}/lessons                         | any        | List lessons (by position)    |
| PATCH  | /{id}/lessons/{lid}                   | instructor | Update lesson content         |
| PATCH  | /{id}/lessons/{lid}/reorder           | instructor | Move lesson, compact siblings |
| DELETE | /{id}/lessons/{lid}                   | instructor | Delete + compact positions    |

### Planned (Sessions 3–5)
- `/api/enrollments` — enroll, bulk enroll, progress update, CSV export
- `/api/dashboard` — stats, inactivity alerts, weekly completions chart
- `/api/discussions` — threads and posts (nested, soft-delete)
- `/api/activity-log` — paginated, filter by event type / course

---

## Auth Flow

```
Client                      FastAPI
  │                            │
  ├──POST /api/auth/register──►│  hash password, insert user, log event
  │◄─── { access_token, user } ┤
  │                            │
  ├──POST /api/auth/login ────►│  verify password
  │◄─── { access_token, user } ┤
  │                            │
  ├──GET /api/... ────────────►│  Authorization: Bearer <token>
  │  (protected endpoint)      │  get_current_user dep → decode JWT → load User
  │◄─── 200 / 401 / 403 ───────┤
```

**JWT payload:** `{ sub: user_id, role: "instructor"|"learner", exp }`
Role is embedded so role-check dependencies don't need a DB round-trip.

---

## Role Enforcement

Roles are enforced **server-side** — never UI-only. Three FastAPI dependencies:

| Dependency           | Behaviour                          |
|----------------------|------------------------------------|
| `get_current_user`   | Validates token; returns User      |
| `require_instructor` | 403 if role ≠ instructor           |
| `require_learner`    | 403 if role ≠ learner              |

---

## State Machines

### Course status
```
draft → published  (requires ≥1 lesson; enforced in service layer)
published → archived
archived → draft   (restore)
Invalid transitions → 422 Unprocessable Entity
```

### Enrollment progress
```
not_started → in_progress
in_progress → completed
Backwards transitions → 422
```

Both state machines live in the model layer (`can_transition_to`) so the logic is reusable and testable independently of HTTP.

---

## Inactivity Alerts

Computed on-query — no background job, no extra infra:

```sql
SELECT e.*
FROM enrollments e
WHERE e.learner_id = :learner_id
  AND e.progress != 'completed'
  AND e.alert_dismissed = false
  AND (
      e.last_activity_at IS NULL AND e.enrolled_at < now() - interval '14 days'
      OR
      e.last_activity_at < now() - interval '14 days'
  )
```

- `alert_dismissed` is reset to `false` on any `lesson_completions` insert (re-engagement)
- Alert re-appears if learner re-engages then goes quiet again (flag cleared → 14d passes → re-appears)
- Dismissed via `PATCH /api/enrollments/{id}/dismiss-alert`

---

## Deployment

| Component | Platform         | Notes                                |
|-----------|------------------|--------------------------------------|
| Backend   | Render (free)    | Web Service, `uvicorn app.main:app`  |
| Frontend  | Vercel           | Vite build output                    |
| Database  | Supabase (free)  | Managed Postgres, connection pooling |

---

## Key Design Constraints

- No Alembic — `Base.metadata.create_all` on startup handles schema for dev/assessment
- No background workers — inactivity alerts and stats computed on-query
- No AI features — Gemini integration removed; AI widget is TBD
- Append-only `activity_log` — no UPDATE/DELETE issued anywhere in codebase
- UUID PKs everywhere — avoids ID enumeration attacks