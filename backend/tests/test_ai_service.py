import unittest
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.services import ai_service
from app.schemas.ai import AIConversationMessage


class FakeLLM:
    async def astream(self, _messages):
        yield SimpleNamespace(content="A response")
        yield SimpleNamespace(content="\nwith a second line")


class CapturingLLM:
    def __init__(self):
        self.messages = None

    async def astream(self, messages):
        self.messages = messages
        yield SimpleNamespace(content="A response")


class AIServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_groq_adapter_constructs_for_configured_model(self) -> None:
        with (
            patch.object(ai_service.settings, "ai_provider", "groq"),
            patch.object(ai_service.settings, "ai_model", "openai/gpt-oss-120b"),
            patch.object(ai_service.settings, "ai_api_key", "test-key-not-sent"),
        ):
            llm = ai_service._build_llm()

        self.assertEqual(type(llm).__name__, "ChatGroq")

    async def test_ai_stream_emits_plain_text_sse_chunks(self) -> None:
        with (
            patch.object(ai_service.settings, "ai_api_key", "test-key-not-sent"),
            patch(
                "app.services.ai_service._build_recommend_context",
                new=AsyncMock(return_value="Available courses"),
            ),
            patch("app.services.ai_service._build_llm", return_value=FakeLLM()),
        ):
            chunks = [
                chunk
                async for chunk in ai_service.stream_ai_response(
                    AsyncMock(),
                    mode="recommend",
                    question="Recommend a course",
                )
            ]

        self.assertEqual(
            chunks,
            [
                "data: A response\n\n",
                "data: \\nwith a second line\n\n",
                "data: [DONE]\n\n",
            ],
        )

    async def test_ai_stream_includes_bounded_conversation_history(self) -> None:
        llm = CapturingLLM()
        history = [
            AIConversationMessage(role="user", content="Earlier question"),
            AIConversationMessage(role="assistant", content="Earlier answer"),
        ]
        with (
            patch.object(ai_service.settings, "ai_api_key", "test-key-not-sent"),
            patch(
                "app.services.ai_service._build_recommend_context",
                new=AsyncMock(return_value="Available courses"),
            ),
            patch("app.services.ai_service._build_llm", return_value=llm),
        ):
            _ = [
                chunk
                async for chunk in ai_service.stream_ai_response(
                    AsyncMock(),
                    mode="recommend",
                    question="Follow-up question",
                    history=history,
                )
            ]

        self.assertEqual(
            [(message.type, message.content) for message in llm.messages],
            [
                ("system", ai_service._build_system_prompt("recommend", "Available courses")),
                ("human", "Earlier question"),
                ("ai", "Earlier answer"),
                ("human", "Follow-up question"),
            ],
        )

    async def test_lesson_context_includes_markdown_notes_and_uploaded_files(self) -> None:
        lesson = SimpleNamespace(title="Lists", content="# Lesson notes")
        markdown_file = SimpleNamespace(
            file_name="examples.md",
            content_type="text/markdown",
            data=b"## Attached examples",
        )
        db = AsyncMock()
        db.execute.side_effect = [
            SimpleNamespace(scalar_one_or_none=lambda: lesson),
            SimpleNamespace(scalars=lambda: [markdown_file]),
        ]

        context = await ai_service._build_lesson_context(db, uuid.uuid4())

        self.assertIn("Lesson notes (Markdown):\n# Lesson notes", context)
        self.assertIn("Attached Markdown file (examples.md):\n## Attached examples", context)
