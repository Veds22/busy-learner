# Schema

## Table by table: what columns and types does each one have?

All tables use `UUID` primary keys (`default=uuid.uuid4`) and timezone-aware timestamps (`DateTime(timezone=True)`).

### 1. `users`
- `id` (`UUID`, PK)
- `email` (`VARCHAR(255)`, unique, not null, indexed)
- `hashed_password` (`VARCHAR(255)`, not null)
- `full_name` (`VARCHAR(255)`, not null)
- `role` (`ENUM('instructor', 'learner')`, not null, default `'learner'`)
- `is_active` (`BOOLEAN`, not null, default `true`)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)
- `updated_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 2. `refresh_sessions`
- `id` (`UUID`, PK — matches the `jti` claim in the refresh token)
- `user_id` (`UUID`, FK -> `users.id` `ON DELETE CASCADE`, not null, indexed)
- `expires_at` (`TIMESTAMPTZ`, not null)
- `revoked_at` (`TIMESTAMPTZ`, nullable — set when rotated or logged out)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 3. `courses`
- `id` (`UUID`, PK)
- `instructor_id` (`UUID`, FK -> `users.id` `ON DELETE CASCADE`, not null, indexed)
- `title` (`VARCHAR(255)`, not null)
- `description` (`TEXT`, not null, default `''`)
- `category` (`VARCHAR(100)`, not null, indexed)
- `status` (`ENUM('draft', 'published', 'archived')`, not null, default `'draft'`, indexed)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`, indexed)
- `updated_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 4. `lessons`
- `id` (`UUID`, PK)
- `course_id` (`UUID`, FK -> `courses.id` `ON DELETE CASCADE`, not null, indexed)
- `title` (`VARCHAR(255)`, not null)
- `content` (`TEXT`, not null, default `''` — Markdown lesson body)
- `position` (`INTEGER`, not null, default `1` — 1-based lesson order)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)
- `updated_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 5. `lesson_resources`
- `id` (`UUID`, PK)
- `lesson_id` (`UUID`, FK -> `lessons.id` `ON DELETE CASCADE`, not null, indexed)
- `file_name` (`VARCHAR(255)`, not null)
- `content_type` (`VARCHAR(150)`, not null)
- `size_bytes` (`INTEGER`, not null)
- `data` (`BYTEA`, not null — raw file bytes up to 20 MB)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 6. `lesson_external_resources`
- `id` (`UUID`, PK)
- `lesson_id` (`UUID`, FK -> `lessons.id` `ON DELETE CASCADE`, not null, indexed)
- `title` (`VARCHAR(255)`, not null)
- `url` (`VARCHAR(2083)`, not null)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 7. `lesson_bookmarks`
- `user_id` (`UUID`, PK, FK -> `users.id` `ON DELETE CASCADE`)
- `lesson_id` (`UUID`, PK, FK -> `lessons.id` `ON DELETE CASCADE`)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 8. `enrollments`
- `id` (`UUID`, PK)
- `learner_id` (`UUID`, FK -> `users.id` `ON DELETE CASCADE`, not null, indexed)
- `course_id` (`UUID`, FK -> `courses.id` `ON DELETE CASCADE`, not null, indexed)
- `progress` (`ENUM('not_started', 'in_progress', 'completed')`, not null, default `'not_started'`, indexed)
- `alert_dismissed` (`BOOLEAN`, not null, default `false`)
- `enrolled_at` (`TIMESTAMPTZ`, not null, server default `now()`)
- `completed_at` (`TIMESTAMPTZ`, nullable)
- `last_activity_at` (`TIMESTAMPTZ`, nullable)

### 9. `lesson_completions`
- `id` (`UUID`, PK)
- `enrollment_id` (`UUID`, FK -> `enrollments.id` `ON DELETE CASCADE`, not null, indexed)
- `lesson_id` (`UUID`, FK -> `lessons.id` `ON DELETE CASCADE`, not null, indexed)
- `completed_at` (`TIMESTAMPTZ`, not null, server default `now()`)

### 10. `discussion_threads`
- `id` (`UUID`, PK)
- `course_id` (`UUID`, FK -> `courses.id` `ON DELETE CASCADE`, not null, indexed)
- `lesson_id` (`UUID`, FK -> `lessons.id` `ON DELETE SET NULL`, nullable, indexed)
- `created_by` (`UUID`, FK -> `users.id` `ON DELETE CASCADE`, not null)
- `title` (`VARCHAR(255)`, not null)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`, indexed)

### 11. `discussion_posts`
- `id` (`UUID`, PK)
- `thread_id` (`UUID`, FK -> `discussion_threads.id` `ON DELETE CASCADE`, not null, indexed)
- `author_id` (`UUID`, FK -> `users.id` `ON DELETE CASCADE`, not null)
- `content` (`TEXT`, not null)
- `parent_post_id` (`UUID`, FK -> `discussion_posts.id` `ON DELETE SET NULL`, nullable, indexed)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`)
- `updated_at` (`TIMESTAMPTZ`, not null, server default `now()`)
- `deleted_at` (`TIMESTAMPTZ`, nullable — used for learner soft-deletion)

### 12. `activity_log`
- `id` (`UUID`, PK)
- `actor_id` (`UUID`, FK -> `users.id` `ON DELETE SET NULL`, nullable, indexed)
- `course_id` (`UUID`, FK -> `courses.id` `ON DELETE SET NULL`, nullable, indexed)
- `event_type` (`ENUM(...)`, not null, indexed)
- `description` (`VARCHAR(500)`, not null, default `''`)
- `extra_data` (`TEXT`, nullable — optional JSON string)
- `created_at` (`TIMESTAMPTZ`, not null, server default `now()`, indexed)

---

## Which relationships are one-to-many, and which are many-to-many?

### One-to-Many Relationships
- `users` -> `courses` (one instructor creates many courses)
- `users` -> `refresh_sessions` (one user can have multiple active device sessions)
- `courses` -> `lessons` (one course contains many ordered lessons)
- `lessons` -> `lesson_resources` and `lesson_external_resources` (one lesson has many files and links)
- `courses` -> `discussion_threads` and `lessons` -> `discussion_threads` (one course or lesson has many threads)
- `discussion_threads` -> `discussion_posts` (one thread has many posts)
- `discussion_posts` -> `discussion_posts` (self-referential one-to-many via `parent_post_id` for replies)
- `users` / `courses` -> `activity_log` (one user or course can be referenced by many audit entries)

### Many-to-Many Relationships (Implemented via Join Tables)
- **`users` <-> `courses` via `enrollments`:** A learner can enroll in many courses, and a course can have many enrolled learners. `enrollments` acts as a rich join table storing `progress`, `enrolled_at`, `completed_at`, `last_activity_at`, and `alert_dismissed`.
- **`enrollments` <-> `lessons` via `lesson_completions`:** Tracks which specific lessons have been completed within each enrollment.
- **`users` <-> `lessons` via `lesson_bookmarks`:** A user can bookmark many lessons, and a lesson can be bookmarked by many users (using a composite primary key `(user_id, lesson_id)`).

---

## Which constraints are enforced by the database, and which by application code — and why did you draw the line there?

### Enforced by the Database
- **Referential Integrity & Cascading Deletes:** Foreign keys (`ON DELETE CASCADE` on lessons, enrollments, completions, bookmarks, and resources; `ON DELETE SET NULL` on `activity_log` and `discussion_threads.lesson_id`) ensure orphaned rows cannot exist while preserving audit history if a user or course is deleted.
- **Uniqueness Guarantees:** Unique constraints on `users.email`, `(learner_id, course_id)` in `enrollments`, `(enrollment_id, lesson_id)` in `lesson_completions`, and composite PK `(user_id, lesson_id)` in `lesson_bookmarks` prevent duplicate accounts, double enrollments, or double-counted completions even under concurrent requests.
- **Data Types & Nullability:** PostgreSQL enums (`user_role`, `course_status`, `progress_status`, `log_event_type`) and `NOT NULL` columns guarantee valid primitive values at storage time.

### Enforced by Application Code (Services & Routers)
- **State Machine Transitions:** Rules like `draft -> published` (only when `lesson_count >= 1`) and forward-only `not_started -> in_progress -> completed` live in Python (`CourseStatus.can_transition_to`, `ProgressStatus.can_transition_to`, and service checks). Expressing multi-table rules (like counting lessons before publishing) in Python is cleaner and returns clear `422` / `400` error messages.
- **Role & Ownership Authorization:** Verifying that only the course's owning instructor can edit lessons, remove learners, or hard-delete discussion posts requires checking the authenticated JWT user against `course.instructor_id`.
- **File Size & Extension Validation:** Checking that uploaded lesson resources are <= 20 MB and match allowed MIME types happens in `lessons.py` before reading into memory or inserting into `lesson_resources`.
- **One-Level Reply Depth & Soft Delete:** Ensuring a reply cannot target another reply (`parent_post.parent_post_id is None`) and hiding soft-deleted posts (`deleted_at IS NOT NULL`) is handled in `discussion_service.py`.

---

## What did you deliberately denormalise?

- **`enrollments.progress`, `enrollments.completed_at`, and `enrollments.last_activity_at`:** Technically, a learner's progress status and last activity timestamp could be derived by joining `enrollments`, `lessons`, and `lesson_completions` and counting rows on every request. Storing `progress`, `completed_at`, and `last_activity_at` directly on `enrollments` makes dashboard queries, instructor cohort tables, CSV exports, and 14-day inactivity alert checks fast single-table reads.
- **`activity_log.description`:** Instead of reconstructing human-readable audit messages from foreign keys (which can become `NULL` when a user or course is deleted), each log row stores a pre-formatted `description` string alongside optional JSON `extra_data` at write time.

---

## What would break first if this had 100x the data?

1. **`lesson_resources.data` (`BYTEA` inside PostgreSQL):** Storing up to 20 MB binary files directly in a database table is fine for a small LMS, but at 100x scale it would bloat database size, slow down backups/VACUUM, and exhaust database memory and connection bandwidth during downloads. Moving files to object storage (S3 / Supabase Storage) and storing only the file URL/key in PostgreSQL would be the first architectural upgrade.
2. **AI Lesson Q&A Context Loading (`ai_service.py`):** In `lesson_qa` mode, the backend loads all `.md` resources attached to a lesson into memory (up to 100,000 characters) and sends them in the prompt. With very large courses or heavy concurrent AI usage, this would hit LLM token limits and slow down responses unless replaced with chunked retrieval (RAG).
3. **Unindexed Text Search & Offset Pagination:** Course discovery uses `ILIKE '%query%'` and `OFFSET` pagination, which performs sequential scans as the `courses` table grows. Adding PostgreSQL full-text search (`tsvector` + GIN index) and cursor-based pagination would keep search fast.
