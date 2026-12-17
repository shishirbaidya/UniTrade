import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from .config import settings

ALLOWED = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def save_photos(files: list[UploadFile]) -> list[str]:
    files = [f for f in files if f.filename]
    if len(files) > settings.max_photos:
        raise HTTPException(400, f"You can upload at most {settings.max_photos} photos")

    limit = settings.max_photo_mb * 1024 * 1024
    checked = []
    for f in files:
        ext = ALLOWED.get(f.content_type or "")
        if ext is None:
            raise HTTPException(400, "Photos must be JPG, PNG or WebP images")
        data = f.file.read(limit + 1)
        if len(data) > limit:
            raise HTTPException(400, f"Each photo must be smaller than {settings.max_photo_mb} MB")
        checked.append((ext, data))

    urls = []
    for ext, data in checked:
        name = f"{uuid.uuid4().hex}{ext}"
        (Path(settings.upload_dir) / name).write_bytes(data)
        urls.append(f"/uploads/{name}")
    return urls
