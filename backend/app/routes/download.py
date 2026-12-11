import tempfile
import shutil
from pathlib import Path
from urllib.parse import urlparse

import yt_dlp
import imageio_ffmpeg

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["Downloader"])


class DownloadRequest(BaseModel):
    url: str
    format: str = "mp4"


def validate_instagram_url(url: str):
    parsed = urlparse(url)

    allowed_hosts = {
        "instagram.com",
        "www.instagram.com",
        "m.instagram.com",
    }

    if (
        parsed.scheme not in ("http", "https")
        or parsed.hostname not in allowed_hosts
    ):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid Instagram URL"
        )


@router.post("/download")
def download_reel(request: DownloadRequest):
    validate_instagram_url(request.url)

    if request.format not in ("mp4", "mp3"):
        raise HTTPException(
            status_code=400,
            detail="Unsupported format"
        )

    temp_dir = tempfile.mkdtemp(prefix="instasave_")

    try:
        ffmpeg_path = imageio_ffmpeg.get_ffmpeg_exe()

        options = {
            "format": (
                "best[ext=mp4]/best"
                if request.format == "mp4"
                else "bestaudio/best"
            ),
            "outtmpl": str(Path(temp_dir) / "video.%(ext)s"),
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "restrictfilenames": True,
            "socket_timeout": 20,
            "max_filesize": 100 * 1024 * 1024,
            "ffmpeg_location": ffmpeg_path,
        }

        if request.format == "mp3":
            options["postprocessors"] = [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "192",
            }]

        with yt_dlp.YoutubeDL(options) as downloader:
            downloader.download([request.url])

        extension = ".mp4" if request.format == "mp4" else ".mp3"

        files = list(Path(temp_dir).glob(f"*{extension}"))

        if not files:
            raise Exception("Converted file not found")

        file_path = files[0]

        return FileResponse(
            path=str(file_path),
            media_type=(
                "video/mp4"
                if request.format == "mp4"
                else "audio/mpeg"
            ),
            filename=f"instasave.{request.format}",
            background=BackgroundTask(
                shutil.rmtree,
                temp_dir,
                ignore_errors=True
            ),
        )

    except HTTPException:
        shutil.rmtree(temp_dir, ignore_errors=True)
        raise

    except Exception:
        shutil.rmtree(temp_dir, ignore_errors=True)

        raise HTTPException(
            status_code=422,
            detail=(
                "Unable to process this Reel. "
                "It may be unavailable or unsupported."
            )
        )
