"""Identifies a dish from a photo and matches it against one restaurant's real menu."""

from __future__ import annotations

import base64
import binascii
import hashlib
import json
import threading
import time
from collections import OrderedDict
from typing import Any

from config import get_settings
from rag import _create_client, _gemini_failure, _generation_config
from tools import menu_items_for_restaurant, public_dish_payload


MAX_IMAGE_BYTES = 5 * 1024 * 1024
NO_MATCH = "none"

_CACHE_TTL_SECONDS = 3600
_CACHE_MAX_ENTRIES = 128
_cache: "OrderedDict[str, tuple[float, dict[str, Any]]]" = OrderedDict()
_cache_lock = threading.Lock()


def _detect_mime_type(data: bytes) -> str | None:
    """Identifies the real image format from its bytes instead of trusting the client."""

    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(data) > 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def decode_image(image_base64: str) -> tuple[bytes, str]:
    """Decodes and validates an uploaded image. Raises ValueError with a customer-safe message."""

    payload = image_base64.strip()
    if payload.startswith("data:"):
        payload = payload.split(",", 1)[-1]

    # Base64 is ~4/3 the size of the bytes; reject oversized uploads before decoding.
    if len(payload) > MAX_IMAGE_BYTES * 4 // 3 + 16:
        raise ValueError("That photo is too large. Please use one under 5 MB.")

    try:
        data = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValueError("The photo couldn't be read. Please try another one.") from exc

    if not data:
        raise ValueError("The photo is empty. Please try another one.")
    if len(data) > MAX_IMAGE_BYTES:
        raise ValueError("That photo is too large. Please use one under 5 MB.")

    mime_type = _detect_mime_type(data)
    if mime_type is None:
        raise ValueError("Please use a JPEG, PNG or WebP photo.")

    return data, mime_type


def _build_prompt(restaurant_name: str, items: list[dict[str, Any]]) -> str:
    """Describes the task and lists only this restaurant's dishes as possible answers."""

    menu_lines = "\n".join(
        f"- {item.get('dish_id')}: {item.get('name')} ({item.get('category')}). "
        f"{item.get('description') or ''} Main ingredients: {', '.join(item.get('ingredients', []))}."
        for item in items
    )
    return f"""
You help guests at {restaurant_name} identify a dish from a photo.

Rules:
1. Compare the photo ONLY with the dishes listed below. These are the only valid answers.
2. If the photo does not clearly show one of these dishes, answer "{NO_MATCH}".
   Do not pick a dish just because it is the closest item on the list.
3. If the photo is not food (a person, a document, a room, etc.), set is_food to false and answer "{NO_MATCH}".
4. confidence: "high" only when the dish is visually distinctive and clearly matches;
   "medium" when it plausibly matches but similar dishes could look alike; otherwise "low".
5. observed: describe what is actually visible in at most 20 words. Do not invent ingredients you cannot see.
6. reason: one short sentence explaining the match or why nothing matched.
7. alternative: a second plausible dish from the list, or "{NO_MATCH}".

Menu of {restaurant_name}:
{menu_lines}
""".strip()


def _response_schema(dish_ids: list[str]) -> dict[str, Any]:
    """JSON schema that restricts dish answers to this restaurant's real dish IDs."""

    allowed = [*dish_ids, NO_MATCH]
    return {
        "type": "object",
        "properties": {
            "is_food": {"type": "boolean"},
            "observed": {"type": "string"},
            "best_match": {"type": "string", "enum": allowed},
            "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
            "alternative": {"type": "string", "enum": allowed},
            "reason": {"type": "string"},
        },
        "required": ["is_food", "observed", "best_match", "confidence", "alternative", "reason"],
    }


def _cache_get(key: str) -> dict[str, Any] | None:
    with _cache_lock:
        entry = _cache.get(key)
        if entry is None:
            return None
        stored_at, result = entry
        if time.monotonic() - stored_at > _CACHE_TTL_SECONDS:
            del _cache[key]
            return None
        _cache.move_to_end(key)
        return result


def _cache_put(key: str, result: dict[str, Any]) -> None:
    with _cache_lock:
        _cache[key] = (time.monotonic(), result)
        _cache.move_to_end(key)
        while len(_cache) > _CACHE_MAX_ENTRIES:
            _cache.popitem(last=False)


def _clip(value: Any, limit: int) -> str:
    return str(value or "").strip()[:limit]


def identify_dish(image_base64: str, restaurant_id: str) -> dict[str, Any]:
    """Returns the best real menu match for a dish photo, or an explicit no-match."""

    items = menu_items_for_restaurant(restaurant_id)
    if not items:
        raise ValueError("This restaurant has no dishes to compare the photo with.")

    data, mime_type = decode_image(image_base64)
    settings = get_settings()
    by_id = {item["dish_id"]: item for item in items if item.get("dish_id")}
    dish_ids = list(by_id)

    cache_key = hashlib.sha256(
        json.dumps(
            [restaurant_id, settings.gemini_model, hashlib.sha256(data).hexdigest(), dish_ids]
        ).encode("utf-8")
    ).hexdigest()
    cached = _cache_get(cache_key)
    if cached is not None:
        return cached

    restaurant_name = items[0].get("restaurant_name") or "this restaurant"
    client = _create_client()

    try:
        interaction = client.interactions.create(
            model=settings.gemini_model,
            store=False,
            input=[
                {
                    "type": "user_input",
                    "content": [
                        {"type": "text", "text": _build_prompt(restaurant_name, items)},
                        {
                            "type": "image",
                            "data": base64.b64encode(data).decode("ascii"),
                            "mime_type": mime_type,
                        },
                    ],
                }
            ],
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": _response_schema(dish_ids),
            },
            generation_config=_generation_config(),
        )
    except Exception as exc:
        raise _gemini_failure(exc, "The photo couldn't be analysed right now.") from exc

    try:
        answer = json.loads(interaction.output_text or "")
    except (TypeError, ValueError) as exc:
        raise RuntimeError("The photo couldn't be analysed right now.") from exc

    # Never trust the model's IDs blindly: only dishes that exist on this menu are returned.
    best_id = answer.get("best_match")
    alternative_id = answer.get("alternative")
    is_food = bool(answer.get("is_food"))
    best = by_id.get(best_id) if is_food else None
    alternative = by_id.get(alternative_id) if is_food and alternative_id != best_id else None
    confidence = answer.get("confidence") if answer.get("confidence") in {"high", "medium", "low"} else "low"

    result = {
        "restaurant_id": restaurant_id,
        "is_food": is_food,
        "observed": _clip(answer.get("observed"), 200),
        "reason": _clip(answer.get("reason"), 300),
        "confidence": confidence if best else None,
        "match": public_dish_payload(best) if best else None,
        "alternative": public_dish_payload(alternative) if alternative else None,
    }
    _cache_put(cache_key, result)
    return result
