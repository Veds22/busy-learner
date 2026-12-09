from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_all_tables
from app.routers import auth_router
from app.routers.enrollments import router as enrollments_router
from app.routers.activity_log import router as activity_log_router
from app.routers.courses import router as courses_router
from app.routers.lessons import router as lessons_router
# discovery must come BEFORE courses so GET /api/courses/ is not swallowed
# by the GET /api/courses/{course_id} route in courses_router
from app.routers.discovery import router as discovery_router
from app.routers.stats import router as stats_router
from app.routers.dashboard import router as dashboard_router
from app.routers.discussions import router as discussions_router
from app.routers.alerts import router as alerts_router
from app.routers.ai import router as ai_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_all_tables()
    yield


app = FastAPI(
    title="Busy Learner LMS",
    description="Course delivery & enrollment platform",
    version="0.5.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers (order matters for /api/courses/* prefix) ─────────────────────────
app.include_router(auth_router)
app.include_router(discovery_router)      # GET /api/courses/           (catalogue)
app.include_router(courses_router)        # CRUD /api/courses/{id}      (after discovery)
app.include_router(lessons_router)        # /api/courses/{id}/lessons/*
app.include_router(enrollments_router)    # /api/enrollments/*
app.include_router(activity_log_router)   # /api/activity-log/
app.include_router(stats_router)          # /api/stats/*
app.include_router(dashboard_router)       # /api/dashboard/*
app.include_router(discussions_router)    # /api/courses/{id}/discussions/*
app.include_router(alerts_router)         # /api/alerts/*
app.include_router(ai_router)             # /api/ai/*


@app.get("/health", tags=["meta"])
async def health():
    return {"status": "ok"}