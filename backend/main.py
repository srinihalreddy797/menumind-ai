"""Creates the FastAPI application for the MenuMind AI RAG backend."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import get_settings
from routes import router


settings = get_settings()
BASE_DIR = Path(__file__).resolve().parent
RESTAURANT_ASSETS_DIR = BASE_DIR / "data" / "restaurants"


app = FastAPI(
    title="MenuMind AI",
    description="AI-powered restaurant menu assistant using RAG, ChromaDB, and Gemini.",
    version="3.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(router)
# Restaurant-supplied dish photos: data/restaurants/<restaurant_id>/dishes/<file>,
# served at /media/<restaurant_id>/dishes/<file>. (Paths under /restaurants/.../dishes/
# collide with the dish API route, so photos use their own prefix.)
app.mount(
    "/media",
    StaticFiles(directory=RESTAURANT_ASSETS_DIR, check_dir=False),
    name="restaurant-media",
)
app.mount(
    "/restaurants",
    StaticFiles(directory=RESTAURANT_ASSETS_DIR, check_dir=False),
    name="restaurant-assets",
)


@app.get("/")
def root() -> dict[str, str]:
    """Returns a friendly API status message at the backend root URL."""

    return {
        "message": "MenuMind AI RAG backend is running.",
        "docs": "Open /docs to test the API.",
    }
