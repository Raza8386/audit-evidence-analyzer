import re
import io
import base64
from pathlib import Path
from typing import Optional

from PIL import Image

from ..config import ALLOWED_EXTENSIONS


def get_file_category(filename: str) -> str:
    suffix = Path(filename).suffix.lower()
    for category, exts in ALLOWED_EXTENSIONS.items():
        if suffix in exts:
            return category
    return "unknown"


def compress_evidence(text: str, max_chars: int = 4000) -> str:
    text = re.sub(r'[-=*]{3,}', '', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(
        r'\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b',
        '[UUID]', text, flags=re.IGNORECASE
    )
    text = re.sub(r'\b0x[0-9a-fA-F]{6,}\b', '[ADDR]', text)

    lines = text.splitlines()
    deduped: list[str] = []
    prev: Optional[str] = None
    repeat_count = 0
    for line in lines:
        stripped = re.sub(r'\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}', '[TS]', line.strip())
        if stripped == prev:
            repeat_count += 1
        else:
            if repeat_count > 2:
                deduped.append(f'[...{repeat_count} similar lines omitted...]')
            deduped.append(line)
            prev = stripped
            repeat_count = 0
    if repeat_count > 2:
        deduped.append(f'[...{repeat_count} similar lines omitted...]')
    text = '\n'.join(deduped)

    if len(text) > max_chars:
        keep_start = int(max_chars * 0.6)
        keep_end = max_chars - keep_start
        text = (
            text[:keep_start]
            + f'\n\n[...truncated {len(text) - max_chars} chars...]\n\n'
            + text[-keep_end:]
        )
    return text.strip()


def compress_image(file_bytes: bytes, max_dim: int = 1568) -> str:
    img = Image.open(io.BytesIO(file_bytes))
    if img.mode in ('RGBA', 'P'):
        img = img.convert('RGB')
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format='JPEG', quality=85)
    return base64.standard_b64encode(buf.getvalue()).decode()


def extract_pdf_text(file_bytes: bytes) -> str:
    from pypdf import PdfReader
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = [page.extract_text() or '' for page in reader.pages]
    return '\n\n'.join(pages)


def extract_docx_text(file_bytes: bytes) -> str:
    from docx import Document
    doc = Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return '\n'.join(paragraphs)


def parse_evidence_file(
    filename: str,
    file_bytes: bytes,
) -> dict:
    """
    Returns a content block suitable for the Claude messages API.
    Images → image block; text-based files → text block.
    """
    category = get_file_category(filename)

    if category == "image":
        b64 = compress_image(file_bytes)
        return {
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": "image/jpeg",
                "data": b64,
            },
            "_filename": filename,
        }

    if category == "pdf":
        try:
            raw = extract_pdf_text(file_bytes)
        except Exception as e:
            raw = f"[PDF extraction failed: {e}]"
    elif category == "document":
        try:
            raw = extract_docx_text(file_bytes)
        except Exception as e:
            raw = f"[DOCX extraction failed: {e}]"
    else:
        try:
            raw = file_bytes.decode("utf-8", errors="replace")
        except Exception as e:
            raw = f"[Text decode failed: {e}]"

    compressed = compress_evidence(raw)
    return {
        "type": "text",
        "text": f"[Evidence file: {filename}]\n{compressed}",
        "_filename": filename,
    }


async def parse_evidence_files(files: list[tuple[str, bytes]]) -> tuple[list[dict], bool]:
    """
    Process a list of (filename, bytes) tuples concurrently.
    Returns (content_blocks, has_images).
    """
    import asyncio

    loop = asyncio.get_event_loop()

    async def parse_one(filename: str, data: bytes) -> dict:
        return await loop.run_in_executor(None, parse_evidence_file, filename, data)

    tasks = [parse_one(name, data) for name, data in files]
    blocks = await asyncio.gather(*tasks)

    has_images = any(b.get("type") == "image" for b in blocks)
    # Strip internal _filename key before sending to Claude
    clean_blocks = [{k: v for k, v in b.items() if k != "_filename"} for b in blocks]
    return clean_blocks, has_images
