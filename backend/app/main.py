from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_all_tables
from app.routers import auth_router
from app.routers.courses import router as courses_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables if they don't exist
    # In production you'd use Alembic migrations instead
    await create_all_tables()
    yield
    # Shutdown: nothing to clean up (connection pool closes automatically)


app = FastAPI(
    title="Busy Learner LMS",
    description="Course delivery & enrollment platform",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — allow the Vite dev server and the deployed frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(courses_router)

# Remaining routers will be added in later sessions:
# enrollments, progress, activity_log,
# dashboard, alerts, discussions, stats, csv


@app.get("/health", tags=["meta"])
async def health():
    return {"status": "ok"}