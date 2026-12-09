"""
AI Q&A router — POST /api/ai/ask
Additional Feature C.

Returns a Server-Sent Events (SSE) stream.
Learner access required. Rate limiting left to deployment layer (Render).
"""
from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies.auth import require_learner
from app.dependencies.db import get_db
from app.schemas.ai import AskRequest
from app.services.ai_service import stream_ai_response

router = APIRouter(prefix="/api/ai", tags=["ai"])

DbDep = Annotated[AsyncSession, Depends(get_db)]


@router.post("/ask", dependencies=[Depends(require_learner)])
async def ask(
    body: AskRequest,
    db: DbDep,
) -> StreamingResponse:
    """
    Stream an AI-generated answer as Server-Sent Events.

    **mode: recommend**
    Injects all published courses as context. Use for "which course should I take?" queries.

    **mode: lesson_qa**
    Requires `lesson_id`. Injects that lesson's Markdown notes and attached Markdown files.
    Previous user/assistant messages may be supplied as bounded conversation history.

    Response format: `text/event-stream`
    Each event: `data: <chunk>\\n\\n`
    Terminal event: `data: [DONE]\\n\\n`
    """
    return StreamingResponse(
        stream_ai_response(
            db,
            mode=body.mode,
            question=body.question,
            lesson_id=body.lesson_id,
            history=body.history,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",   # disable Nginx buffering on Render
        },
    )