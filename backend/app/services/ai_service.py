"""
AI Q&A service — Additional Feature C.
Uses LangChain so the provider/model can be swapped via .env with no code changes.

Supported providers (AI_PROVIDER in .env):
  gemini   → ChatGoogleGenerativeAI  (default)
  openai   → ChatOpenAI
  anthropic → ChatAnthropic

Two modes:
  recommend  — injects all published courses as context
  lesson_qa  — injects a single lesson's content

Yields SSE-formatted chunks via LangChain's astream().
"""
from __future__ import annotations

import logging
import uuid
from typing import AsyncGenerator

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment
from app.models.lesson import Lesson
from app.models.lesson_resource import LessonResource
from app.schemas.ai import AIConversationMessage

logger = logging.getLogger(__name__)

_MAX_LESSON_CONTEXT_CHARS = 100_000


# ──────────────────────────────────────────────────────────────────────────────
# LLM factory — swap provider/model purely from config
# ──────────────────────────────────────────────────────────────────────────────

def _build_llm():
    provider = (settings.ai_provider or "gemini").lower()

    if provider == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model=settings.ai_model,
            google_api_key=settings.ai_api_key,
            temperature=0.7,
            max_output_tokens=1024,
            streaming=True,
        )

    if provider == "openai":
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
        )

    if provider == "anthropic":
        from langchain_anthropic import ChatAnthropic
        return ChatAnthropic(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
        )

    if provider == "groq":
        from langchain_groq import ChatGroq
        return ChatGroq(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
        )

    if provider == "openrouter":
        # OpenRouter is OpenAI-compatible — point base_url at their API
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            base_url="https://openrouter.ai/api/v1",
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
            default_headers={
                "HTTP-Referer": settings.frontend_url,   # required by OpenRouter
                "X-Title": "busy-learner",
            },
        )

    if provider == "ollama":
        # Local Ollama — no API key needed
        from langchain_ollama import ChatOllama
        return ChatOllama(
            model=settings.ai_model,
            temperature=0.7,
            num_predict=1024,
        )

    if provider == "mistral":
        from langchain_mistralai import ChatMistralAI
        return ChatMistralAI(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            temperature=0.7,
            max_tokens=1024,
        )

    if provider == "cohere":
        from langchain_cohere import ChatCohere
        return ChatCohere(
            model=settings.ai_model,
            cohere_api_key=settings.ai_api_key,
            temperature=0.7,
            max_tokens=1024,
        )

    if provider == "together":
        # Together AI is OpenAI-compatible
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            base_url="https://api.together.xyz/v1",
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
        )

    if provider == "fireworks":
        # Fireworks AI is OpenAI-compatible
        from langchain_openai import ChatOpenAI
        return ChatOpenAI(
            model=settings.ai_model,
            api_key=settings.ai_api_key,
            base_url="https://api.fireworks.ai/inference/v1",
            temperature=0.7,
            max_tokens=1024,
            streaming=True,
        )

    raise ValueError(
        f"Unsupported AI_PROVIDER: '{provider}'. "
        "Choose: gemini | openai | anthropic | groq | openrouter | "
        "ollama | mistral | cohere | together | fireworks"
    )

# ──────────────────────────────────────────────────────────────────────────────
# Context builders
# ──────────────────────────────────────────────────────────────────────────────

async def _build_recommend_context(db: AsyncSession) -> str:
    result = await db.execute(
        select(Course)
        .where(Course.status == CourseStatus.published)
        .order_by(Course.category, Course.title)
    )
    courses = list(result.scalars())
    if not courses:
        return "No courses are currently published."
    lines = ["Available courses:\n"]
    for c in courses:
        lines.append(f"- [{c.category}] {c.title}: {c.description or 'No description.'}")
    return "\n".join(lines)


async def _build_lesson_context(db: AsyncSession, lesson_id: uuid.UUID) -> str:
    result = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    lesson = result.scalar_one_or_none()
    if not lesson:
        return "Lesson not found."

    resources_result = await db.execute(
        select(LessonResource)
        .where(
            LessonResource.lesson_id == lesson_id,
            LessonResource.content_type == "text/markdown",
        )
        .order_by(LessonResource.created_at, LessonResource.id)
    )
    sections = [
        f"Lesson title: {lesson.title}\n\nLesson notes (Markdown):\n"
        f"{lesson.content or '(no content)'}"
    ]
    for resource in resources_result.scalars():
        markdown = resource.data.decode("utf-8-sig")
        sections.append(f"Attached Markdown file ({resource.file_name}):\n{markdown}")

    context = "\n\n".join(sections)
    if len(context) > _MAX_LESSON_CONTEXT_CHARS:
        return (
            context[:_MAX_LESSON_CONTEXT_CHARS]
            + "\n\n[Lesson context truncated because it exceeds the AI context limit.]"
        )
    return context


async def learner_can_query_lesson(
    db: AsyncSession,
    *,
    learner_id: uuid.UUID,
    lesson_id: uuid.UUID,
) -> bool:
    result = await db.execute(
        select(Lesson.id)
        .join(Enrollment, Enrollment.course_id == Lesson.course_id)
        .where(
            Lesson.id == lesson_id,
            Enrollment.learner_id == learner_id,
        )
    )
    return result.scalar_one_or_none() is not None


def _build_system_prompt(mode: str, context: str) -> str:
    if mode == "recommend":
        return (
            "You are a helpful course advisor for an online learning platform. "
            "Use the following course catalogue to answer the learner's question. "
            "Be concise, friendly, and suggest the most relevant courses.\n\n"
            f"{context}"
        )
    return (
        "You are a helpful tutor. Answer the learner's question based only "
        "on the lesson content provided below. If the answer is not in the "
        "lesson, say so.\n\n"
        f"{context}"
    )


# ──────────────────────────────────────────────────────────────────────────────
# SSE streaming generator
# ──────────────────────────────────────────────────────────────────────────────

async def stream_ai_response(
    db: AsyncSession,
    *,
    mode: str,
    question: str,
    lesson_id: uuid.UUID | None = None,
    history: list[AIConversationMessage] | None = None,
) -> AsyncGenerator[str, None]:
    """
    Async generator — yields SSE-formatted chunks.
    Each chunk : "data: <text>\n\n"
    Final chunk : "data: [DONE]\n\n"
    """
    if not settings.ai_api_key:
        yield "data: AI service is not configured (missing AI_API_KEY).\n\n"
        yield "data: [DONE]\n\n"
        return

    if mode not in ("recommend", "lesson_qa"):
        yield f"data: Unknown mode '{mode}'. Use 'recommend' or 'lesson_qa'.\n\n"
        yield "data: [DONE]\n\n"
        return

    if mode == "lesson_qa" and not lesson_id:
        yield "data: lesson_id is required for lesson_qa mode.\n\n"
        yield "data: [DONE]\n\n"
        return

    try:
        # Build context
        if mode == "recommend":
            context = await _build_recommend_context(db)
        else:
            context = await _build_lesson_context(db, lesson_id)

        system_prompt = _build_system_prompt(mode, context)

        llm = _build_llm()
        messages = [
            SystemMessage(content=system_prompt),
            *[
                HumanMessage(content=message.content)
                if message.role == "user"
                else AIMessage(content=message.content)
                for message in history or []
            ],
            HumanMessage(content=question),
        ]

        async for chunk in llm.astream(messages):
            text = chunk.content
            if text:
                safe = text.replace("\n", "\\n")
                yield f"data: {safe}\n\n"

    except Exception:
        logger.exception("AI response generation failed")
        yield "event: error\ndata: The AI assistant could not complete this request. Check backend logs.\n\n"

    yield "data: [DONE]\n\n"