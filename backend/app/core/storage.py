from pathlib import Path
from typing import Tuple
import uuid
from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
ALLOWED_PHOTO_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
}
ALLOWED_PHOTO_CONTENT_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
}
MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


def get_hall_photos_dir() -> Path:
    """Return the public hall photographs directory (separate from private verification docs)."""
    base = Path(settings.UPLOAD_DIR)
    if not base.is_absolute():
        base = (Path(__file__).resolve().parents[2] / base).resolve()
    photos_dir = base / "hall_photos"
    photos_dir.mkdir(parents=True, exist_ok=True)
    return photos_dir


async def save_hall_photo_file(upload: UploadFile) -> str:
    """Validate and save a hall photograph, returning its public /media/hall_photos/... URL."""
    if not upload.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded photo must have a valid filename.",
        )

    ext = Path(upload.filename).suffix.lower()
    if ext not in ALLOWED_PHOTO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported photo type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_PHOTO_EXTENSIONS))}.",
        )

    if upload.content_type and upload.content_type.lower() not in ALLOWED_PHOTO_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported photo content type '{upload.content_type}'.",
        )

    content = await upload.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded photo is empty.")
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Photo exceeds maximum allowed size of 5 MB.",
        )

    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest_path = get_hall_photos_dir() / safe_name
    dest_path.write_bytes(content)
    return f"/media/hall_photos/{safe_name}"


def get_private_upload_dir() -> Path:
    """Return the private verification upload directory outside public frontend folders."""
    base = Path(settings.UPLOAD_DIR)
    if not base.is_absolute():
        base = (Path(__file__).resolve().parents[2] / base).resolve()
    private_dir = base / "private_verification"
    private_dir.mkdir(parents=True, exist_ok=True)
    return private_dir


async def save_private_verification_file(upload: UploadFile) -> Tuple[str, str]:
    """Validate file type/size and store privately with a UUID filename.

    Returns (original_filename, absolute_stored_path_str).
    """
    if not upload.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must have a valid filename.",
        )

    ext = Path(upload.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed types: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
        )

    if upload.content_type and upload.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported content type '{upload.content_type}'.",
        )

    content = await upload.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    safe_name = f"{uuid.uuid4().hex}{ext}"
    dest_path = get_private_upload_dir() / safe_name
    dest_path.write_bytes(content)
    return Path(upload.filename).name, str(dest_path)
