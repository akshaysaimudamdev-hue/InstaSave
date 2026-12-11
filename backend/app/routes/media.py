import os
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

router = APIRouter(prefix="/api", tags=["Media"])

BASE_DIR = Path(__file__).resolve().parents[2]
TEMP_DIR = BASE_DIR / "temp"

TEMP_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB


@router.post("/upload")
async def upload_video(file: UploadFile = File(...)):

    if not file.filename or Path(file.filename).suffix.lower() != ".mp4":
        raise HTTPException(
            status_code=400,
            detail="Only MP4 files are supported."
        )

    if file.content_type != "video/mp4":
        raise HTTPException(
            status_code=400,
            detail="Invalid video content type."
        )

    file_id = str(uuid.uuid4())
    file_path = TEMP_DIR / f"{file_id}.mp4"

    size = 0
    first_chunk = True

    try:
        with open(file_path, "wb") as output:

            while True:
                chunk = await file.read(1024 * 1024)

                if not chunk:
                    break

                if first_chunk:
                    if len(chunk) < 8 or chunk[4:8] != b"ftyp":
                        raise HTTPException(
                            status_code=400,
                            detail="Invalid MP4 video."
                        )
                    first_chunk = False

                size += len(chunk)

                if size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="Maximum file size is 100 MB."
                    )

                output.write(chunk)

        if size == 0:
            raise HTTPException(
                status_code=400,
                detail="Empty file."
            )

        return {
            "success": True,
            "file_id": file_id,
            "filename": file.filename,
            "size": size,
            "message": "Video uploaded successfully."
        }

    except Exception:
        file_path.unlink(missing_ok=True)
        raise

    finally:
        await file.close()


@router.get("/download/{file_id}")
def download_video(file_id: str):

    if not re.fullmatch(
        r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}",
        file_id
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid file ID."
        )

    file_path = TEMP_DIR / f"{file_id}.mp4"

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video not found or expired."
        )

    return FileResponse(
        path=file_path,
        media_type="video/mp4",
        filename="instasave-video.mp4"
    )


@router.delete("/temp/{file_id}")
def delete_video(file_id: str):

    if not re.fullmatch(
        r"[0-9a-f-]{36}",
        file_id
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid file ID."
        )

    file_path = TEMP_DIR / f"{file_id}.mp4"

    if not file_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="Video not found."
        )

    file_path.unlink()

    return {
        "success": True,
        "message": "Temporary video deleted."
    }