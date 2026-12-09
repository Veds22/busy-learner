import io
import unittest
import uuid
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException
from starlette.datastructures import UploadFile

from app.routers.lessons import create_lesson_resource_link, upload_lesson_resource
from app.schemas.lesson import LessonResourceLinkCreate


class LessonResourceUploadTests(unittest.IsolatedAsyncioTestCase):
    async def test_upload_stores_supported_file_with_safe_filename(self) -> None:
        course_id = uuid.uuid4()
        lesson_id = uuid.uuid4()
        instructor_id = uuid.uuid4()
        resource = SimpleNamespace(
            id=uuid.uuid4(),
            lesson_id=lesson_id,
            file_name="notes.pdf",
            content_type="application/pdf",
            size_bytes=7,
            created_at=datetime.now(timezone.utc),
        )
        db = AsyncMock()

        with patch(
            "app.routers.lessons.lesson_service.create_lesson_resource",
            new=AsyncMock(return_value=resource),
        ) as create_resource:
            result = await upload_lesson_resource(
                course_id=course_id,
                lesson_id=lesson_id,
                db=db,
                current_user=SimpleNamespace(id=instructor_id),
                file=UploadFile(
                    filename=r"C:\fakepath\notes.pdf",
                    file=io.BytesIO(b"content"),
                ),
            )

        self.assertEqual(result.file_name, "notes.pdf")
        self.assertEqual(result.size_bytes, 7)
        create_resource.assert_awaited_once()
        self.assertEqual(create_resource.await_args.kwargs["data"], b"content")

    async def test_upload_rejects_unsupported_file_types(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            await upload_lesson_resource(
                course_id=uuid.uuid4(),
                lesson_id=uuid.uuid4(),
                db=AsyncMock(),
                current_user=SimpleNamespace(id=uuid.uuid4()),
                file=UploadFile(filename="script.exe", file=io.BytesIO(b"content")),
            )

        self.assertEqual(raised.exception.status_code, 415)

    async def test_upload_rejects_files_over_size_limit(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            await upload_lesson_resource(
                course_id=uuid.uuid4(),
                lesson_id=uuid.uuid4(),
                db=AsyncMock(),
                current_user=SimpleNamespace(id=uuid.uuid4()),
                file=UploadFile(
                    filename="large.pdf",
                    file=io.BytesIO(b"x" * (20 * 1024 * 1024 + 1)),
                ),
            )

        self.assertEqual(raised.exception.status_code, 413)

    async def test_link_resource_is_saved_as_external_link(self) -> None:
        course_id = uuid.uuid4()
        lesson_id = uuid.uuid4()
        instructor_id = uuid.uuid4()
        resource = SimpleNamespace(
            id=uuid.uuid4(),
            lesson_id=lesson_id,
            title="Python video",
            url="https://youtu.be/dQw4w9WgXcQ",
            created_at=datetime.now(timezone.utc),
        )
        db = AsyncMock()

        with patch(
            "app.routers.lessons.lesson_service.create_lesson_external_resource",
            new=AsyncMock(return_value=resource),
        ) as create_resource:
            result = await create_lesson_resource_link(
                course_id=course_id,
                lesson_id=lesson_id,
                body=LessonResourceLinkCreate(
                    title="Python video",
                    url="https://youtu.be/dQw4w9WgXcQ",
                ),
                db=db,
                current_user=SimpleNamespace(id=instructor_id),
            )

        self.assertEqual(result.kind, "link")
        self.assertEqual(result.title, "Python video")
        create_resource.assert_awaited_once()
