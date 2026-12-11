from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.media import router as media_router
from app.routes.download import router as download_router
app = FastAPI(
    title="InstaSave API",
    description="Media processing backend",
    version="1.0.0"
)
app.include_router(download_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)

app.include_router(media_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to InstaSave API",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "InstaSave Backend"
    }