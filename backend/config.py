"""Loads environment settings for the MenuMind AI backend."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Defines every environment variable used by the backend."""

    gemini_api_key: str = ""
    google_gemini_api_key: str = ""
    openweather_api_key: str = ""
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:3000,http://127.0.0.1:3000"
    )
    gemini_model: str = "gemini-3.5-flash-lite"
    # Per-attempt limit for each Gemini call (a chat turn makes up to two calls).
    gemini_timeout_seconds: int = 20
    # Extra attempts per call after a failure, with a short 1-2s pause.
    gemini_max_retries: int = 1
    # minimal | low | medium | high. "minimal" cut a tool-using turn from ~50s to ~5s.
    gemini_thinking_level: str = "minimal"
    menu_path: str = "data/menu.json"
    chroma_path: str = "chroma_store"
    chroma_collection_name: str = "restaurant_menu"
    # "onnx" runs all-MiniLM-L6-v2 without PyTorch (small enough for free hosting).
    # "sentence-transformers" uses embedding_model_name and needs that package installed.
    embedding_backend: str = "onnx"
    # Optional folder (relative to backend/) for the downloaded ONNX model; default is ~/.cache/chroma.
    embedding_cache_dir: str = ""
    embedding_model_name: str = "sentence-transformers/all-MiniLM-L6-v2"
    restaurant_faqs: str = (
        "Hours: 10 AM to 10 PM daily. "
        "Reservations: Call the restaurant or ask the assistant. "
        "Delivery: Available within 5 km. "
        "Popular items: biryani, paneer tikka, tomato soup, fresh lime juice. "
        "Payment: Cash, card, and UPI accepted."
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def allowed_origins(self) -> list[str]:
        """Returns CORS origins as a clean list for FastAPI."""

        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def active_gemini_api_key(self) -> str:
        """Returns the preferred Gemini API key variable while supporting the old name."""

        return self.gemini_api_key or self.google_gemini_api_key


@lru_cache
def get_settings() -> Settings:
    """Creates one cached Settings object for the whole app."""

    return Settings()
