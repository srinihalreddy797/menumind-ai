"""Contains stateless helper tools that MenuMind AI can use."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import requests

from config import get_settings


BASE_DIR = Path(__file__).resolve().parent


def load_menu_items() -> list[dict[str, Any]]:
    """Loads the menu JSON so tools can inspect real restaurant data."""

    settings = get_settings()
    menu_file = BASE_DIR / settings.menu_path

    if not menu_file.exists():
        raise FileNotFoundError("Menu data file was not found.")

    with menu_file.open("r", encoding="utf-8") as file:
        return json.load(file)


def get_restaurants() -> list[dict[str, Any]]:
    """Returns restaurant records derived from the menu data."""

    restaurants: dict[str, dict[str, Any]] = {}

    for item in load_menu_items():
        restaurant_id = item.get("restaurant_id", "default")
        restaurants.setdefault(
            restaurant_id,
            {
                "restaurant_id": restaurant_id,
                "restaurant_name": item.get("restaurant_name", "MenuMind Restaurant"),
            },
        )

    return sorted(restaurants.values(), key=lambda restaurant: restaurant["restaurant_id"])


def get_restaurant(restaurant_id: str) -> dict[str, Any] | None:
    """Returns one restaurant by ID."""

    normalized_id = _normalize(restaurant_id)

    for restaurant in get_restaurants():
        if _normalize(restaurant["restaurant_id"]) == normalized_id:
            return restaurant

    return None


def menu_items_for_restaurant(restaurant_id: str | None = None) -> list[dict[str, Any]]:
    """Returns menu items, optionally restricted to one restaurant."""

    items = load_menu_items()

    if not restaurant_id:
        return items

    normalized_id = _normalize(restaurant_id)
    return [
        item
        for item in items
        if _normalize(item.get("restaurant_id")) == normalized_id
    ]


def menu_item_to_text(item: dict[str, Any]) -> str:
    """Converts one menu item into searchable text for embeddings and prompts."""

    ingredients = ", ".join(item.get("ingredients", []))
    allergens = ", ".join(item.get("allergens", [])) or "none listed"
    # Optional, restaurant-supplied serving size (e.g. "Serves 2 · about 450 g").
    # Only appended when present, so existing menus embed exactly as before.
    portion = str(item.get("portion") or "").strip()
    portion_text = f" Portion: {portion}." if portion else ""

    return (
        f"Restaurant: {item.get('restaurant_name')} ({item.get('restaurant_id')}). "
        f"Dish ID: {item.get('dish_id')}. "
        f"Dish: {item.get('name')}. "
        f"Category: {item.get('category')}. "
        f"Description: {item.get('description')}. "
        f"Ingredients: {ingredients}. "
        f"Price: {item.get('price')}. "
        f"Spice level: {item.get('spice_level')}/10. "
        f"Diet type: {item.get('dietary_type') or item.get('diet_type')}. "
        f"Allergens: {allergens}. "
        f"Calories: {item.get('calories')}."
        f"{portion_text}"
    )


def public_dish_payload(item: dict[str, Any]) -> dict[str, Any]:
    """Returns the public restaurant-aware dish API shape."""

    return {
        "restaurant_id": item.get("restaurant_id"),
        "restaurant_name": item.get("restaurant_name"),
        "dish_id": item.get("dish_id"),
        "name": item.get("name"),
        "image_url": item.get("image_url") or "",
        "description": item.get("description"),
        "ingredients": item.get("ingredients", []),
        "spice_level": item.get("spice_level"),
        "allergens": item.get("allergens", []),
        "price": item.get("price"),
        "dietary_type": item.get("dietary_type") or item.get("diet_type"),
        "category": item.get("category"),
        "calories": item.get("calories"),
        "portion": item.get("portion") or "",
    }


def _normalize(value: Any) -> str:
    """Normalizes values for simple case-insensitive menu matching."""

    return str(value or "").strip().lower()


_DIET_ALIASES = {
    "veg": "vegetarian",
    "vegetarian": "vegetarian",
    "pure veg": "vegetarian",
    "non-veg": "non-vegetarian",
    "non veg": "non-vegetarian",
    "nonveg": "non-vegetarian",
    "non-vegetarian": "non-vegetarian",
    "non vegetarian": "non-vegetarian",
}

# Menu spice levels are numeric on a 0-10 scale; words map to inclusive ranges.
_SPICE_RANGES = {
    "none": (0, 0),
    "no spice": (0, 0),
    "mild": (1, 3),
    "medium": (4, 6),
    "spicy": (7, 10),
    "hot": (7, 10),
}


def _canonical_diet(value: Any) -> str:
    """Maps diet labels such as 'veg' or 'non-veg' to one canonical value."""

    normalized = _normalize(value)
    return _DIET_ALIASES.get(normalized, normalized)


def _item_diet(item: dict[str, Any]) -> str:
    """Returns the canonical diet of a menu item from either diet field."""

    return _canonical_diet(item.get("dietary_type") or item.get("diet_type"))


def _spice_matches(item_level: Any, requested: Any) -> bool:
    """Checks a numeric menu spice level against a word or a number."""

    try:
        level = float(item_level)
    except (TypeError, ValueError):
        return _normalize(item_level) == _normalize(requested)

    requested_text = _normalize(requested)

    if requested_text in _SPICE_RANGES:
        low, high = _SPICE_RANGES[requested_text]
        return low <= level <= high

    try:
        return level == float(requested_text)
    except ValueError:
        return False


def _item_contains_ingredient(item: dict[str, Any], ingredient: str) -> bool:
    """Checks if a menu item contains an ingredient by name."""

    ingredient_name = _normalize(ingredient)
    return any(ingredient_name in _normalize(value) for value in item.get("ingredients", []))


# Words guests use for an allergen, and ingredient words that reveal it even when the
# menu's allergen list is incomplete. Erring towards excluding a dish is intentional.
ALLERGEN_ALIASES = {
    "dairy": ("dairy", "milk", "lactose", "cheese"),
    "gluten": ("gluten", "wheat"),
    "soy": ("soy", "soya"),
    "egg": ("egg",),
    "fish": ("fish",),
    "shellfish": ("shellfish", "prawn", "shrimp", "crab"),
    "peanut": ("peanut", "groundnut"),
    "nut": ("nut", "tree nut", "cashew", "almond", "walnut", "pistachio"),
    "sesame": ("sesame",),
    "mustard": ("mustard",),
}
_ALLERGEN_INGREDIENTS = {
    "dairy": ("milk", "cheese", "paneer", "yogurt", "curd", "butter", "cream", "ghee"),
    "gluten": ("wheat", "maida", "noodles"),
    "soy": ("soy", "soya", "tofu"),
    "nut": ("nut", "nuts", "cashew", "almond", "walnut", "pistachio", "peanut", "groundnut"),
}


def canonical_allergen(value: Any) -> str:
    """Maps words such as 'milk' or 'peanuts' to one allergen name."""

    normalized = _normalize(value)
    for allergen, aliases in ALLERGEN_ALIASES.items():
        if any(normalized in (alias, f"{alias}s") for alias in aliases):
            return allergen
    return normalized


def item_has_allergen(item: dict[str, Any], allergen: str) -> bool:
    """Checks the listed allergens first, then ingredient names that imply the allergen."""

    target = canonical_allergen(allergen)
    if target in {canonical_allergen(value) for value in item.get("allergens", [])}:
        return True

    words = _ALLERGEN_INGREDIENTS.get(target) or ALLERGEN_ALIASES.get(target) or (target,)
    pattern = rf"\b(?:{'|'.join(re.escape(word) for word in words)})s?\b"
    return any(re.search(pattern, _normalize(value)) for value in item.get("ingredients", []))


def _is_vegan_candidate(item: dict[str, Any]) -> bool:
    """Infers a vegan candidate only from explicit menu fields."""

    blocked_allergens = {"dairy", "egg", "fish"}
    blocked_ingredients = {"paneer", "yogurt", "cream", "butter", "egg", "chicken", "fish"}
    allergens = {_normalize(allergen) for allergen in item.get("allergens", [])}
    ingredients = {_normalize(ingredient) for ingredient in item.get("ingredients", [])}

    return (
        _item_diet(item) == "vegetarian"
        and allergens.isdisjoint(blocked_allergens)
        and ingredients.isdisjoint(blocked_ingredients)
    )


def filter_menu(
    restaurant_id: str | None = None,
    diet_type: str | None = None,
    vegan: bool | None = None,
    spice_level: str | None = None,
    max_price: float | None = None,
    min_price: float | None = None,
    category: str | None = None,
    ingredient: str | None = None,
    allergen_to_avoid: str | None = None,
    ingredients_to_avoid: list[str] | None = None,
    allergens_to_avoid: list[str] | None = None,
) -> dict[str, Any]:
    """Filters menu items using structured user preferences."""

    matches = menu_items_for_restaurant(restaurant_id)

    if diet_type:
        requested_diet = _canonical_diet(diet_type)
        matches = [item for item in matches if _item_diet(item) == requested_diet]

    if vegan is True:
        matches = [item for item in matches if _is_vegan_candidate(item)]

    if spice_level not in (None, ""):
        matches = [item for item in matches if _spice_matches(item.get("spice_level"), spice_level)]

    if max_price is not None:
        matches = [item for item in matches if float(item.get("price", 0)) <= max_price]

    if min_price is not None:
        matches = [item for item in matches if float(item.get("price", 0)) >= min_price]

    if category:
        matches = [
            item for item in matches if _normalize(category) in _normalize(item.get("category"))
        ]

    if ingredient:
        matches = [item for item in matches if _item_contains_ingredient(item, ingredient)]

    if allergen_to_avoid:
        matches = [item for item in matches if not item_has_allergen(item, allergen_to_avoid)]

    for avoided_ingredient in ingredients_to_avoid or []:
        matches = [
            item
            for item in matches
            if not _item_contains_ingredient(item, avoided_ingredient)
        ]

    for avoided_allergen in allergens_to_avoid or []:
        matches = [item for item in matches if not item_has_allergen(item, avoided_allergen)]

    return {
        "count": len(matches),
        "items": matches,
        "message": "Matching dishes found." if matches else "No matching dishes found.",
    }


def get_dish_details(
    dish_name: str | None = None,
    restaurant_id: str | None = None,
    dish_id: str | None = None,
) -> dict[str, Any]:
    """Returns details for one dish if it exists in menu.json."""

    normalized_name = _normalize(dish_name)
    normalized_dish_id = _normalize(dish_id)

    for item in menu_items_for_restaurant(restaurant_id):
        item_name = _normalize(item.get("name"))
        item_dish_id = _normalize(item.get("dish_id"))

        if normalized_dish_id and normalized_dish_id == item_dish_id:
            return {"found": True, "item": item}

        if normalized_name and (normalized_name == item_name or normalized_name in item_name):
            return {"found": True, "item": item}

    return {
        "found": False,
        "message": "I couldn't find that dish in the menu.",
    }


def recommend_dishes(
    preference: str,
    restaurant_id: str | None = None,
    diet_type: str | None = None,
    vegan: bool | None = None,
    spice_level: str | None = None,
    max_price: float | None = None,
    min_price: float | None = None,
    category: str | None = None,
    ingredient: str | None = None,
    allergen_to_avoid: str | None = None,
    ingredients_to_avoid: list[str] | None = None,
    allergens_to_avoid: list[str] | None = None,
    limit: int | None = None,
) -> dict[str, Any]:
    """Ranks menu recommendations using available menu fields and user preferences."""

    filtered = filter_menu(
        restaurant_id=restaurant_id,
        diet_type=diet_type,
        vegan=vegan,
        spice_level=spice_level,
        max_price=max_price,
        min_price=min_price,
        category=category,
        ingredient=ingredient,
        allergen_to_avoid=allergen_to_avoid,
        ingredients_to_avoid=ingredients_to_avoid,
        allergens_to_avoid=allergens_to_avoid,
    )
    structured_filter_used = any(
        value not in (None, [], "")
        for value in [
            diet_type,
            vegan,
            spice_level,
            max_price,
            min_price,
            category,
            ingredient,
            allergen_to_avoid,
            ingredients_to_avoid,
            allergens_to_avoid,
        ]
    )
    preference_words = {
        word
        for word in _normalize(preference).replace(",", " ").split()
        if len(word) > 2
    }
    ranked_items: list[dict[str, Any]] = []

    for item in filtered["items"]:
        searchable_text = _normalize(menu_item_to_text(item))
        score = sum(1 for word in preference_words if word in searchable_text)

        if "healthy" in preference_words or "low" in preference_words:
            score += 2 if int(item.get("calories", 9999)) <= 430 else 0

        if "filling" in preference_words or "hungry" in preference_words:
            score += 2 if int(item.get("calories", 0)) >= 500 else 0

        if "dinner" in preference_words:
            score += 2 if _normalize(item.get("category")) in {"main course", "north indian"} else 0

        ranked_items.append({"score": score, "item": item})

    ranked_items.sort(key=lambda entry: (-entry["score"], float(entry["item"].get("price", 0))))
    # Broad exact-filter recommendations should expose every matching menu item to
    # Gemini; otherwise equally valid dishes can disappear because of an arbitrary
    # default top-3 cutoff.
    effective_limit = len(ranked_items) if structured_filter_used and limit is None else (limit or 3)
    recommendations = [entry["item"] for entry in ranked_items[: max(effective_limit, 1)]]

    return {
        "count": len(recommendations),
        "total_candidates": len(ranked_items),
        "items": recommendations,
        "message": "Recommendations found." if recommendations else "No matching recommendations found.",
    }


def calculate_bill(
    subtotal: float,
    gst_percent: float = 0.0,
    discount_percent: float = 0.0,
    split_count: int = 1,
) -> dict[str, float]:
    """Calculates GST, discount, final bill total, and split amount."""

    safe_subtotal = max(subtotal, 0.0)
    safe_gst_percent = max(gst_percent, 0.0)
    safe_discount_percent = min(max(discount_percent, 0.0), 100.0)
    safe_split_count = max(split_count, 1)

    discount_amount = safe_subtotal * (safe_discount_percent / 100)
    discounted_subtotal = safe_subtotal - discount_amount
    gst_amount = discounted_subtotal * (safe_gst_percent / 100)
    total_amount = discounted_subtotal + gst_amount
    amount_per_person = total_amount / safe_split_count

    return {
        "subtotal": round(safe_subtotal, 2),
        "discount_percent": round(safe_discount_percent, 2),
        "discount_amount": round(discount_amount, 2),
        "gst_percent": round(safe_gst_percent, 2),
        "gst_amount": round(gst_amount, 2),
        "total_amount": round(total_amount, 2),
        "split_count": float(safe_split_count),
        "amount_per_person": round(amount_per_person, 2),
    }


def get_weather_recommendation(city: str) -> dict[str, Any]:
    """Gets current weather from OpenWeather and returns a menu recommendation."""

    settings = get_settings()

    if not settings.openweather_api_key:
        return {
            "city": city,
            "error": "OpenWeather API key is missing.",
            "recommendation": "Please add OPENWEATHER_API_KEY to your .env file.",
        }

    response = requests.get(
        "https://api.openweathermap.org/data/2.5/weather",
        params={
            "q": city,
            "appid": settings.openweather_api_key,
            "units": "metric",
        },
        timeout=10,
    )

    if response.status_code != 200:
        return {
            "city": city,
            "error": "Could not fetch weather for this city.",
            "recommendation": "Please check the city name and try again.",
        }

    data = response.json()
    temperature = float(data["main"]["temp"])
    conditions = [
        item["main"].lower()
        for item in data.get("weather", [])
        if "main" in item
    ]

    is_raining = any(condition in {"rain", "drizzle", "thunderstorm"} for condition in conditions)

    if is_raining:
        recommendation = "It is raining, so recommend hot snacks like pakoras or samosas."
    elif temperature <= 18:
        recommendation = "It is cold, so recommend soup."
    elif temperature >= 30:
        recommendation = "It is hot, so recommend fresh juice."
    else:
        recommendation = "The weather is pleasant, so recommend a balanced meal."

    return {
        "city": data.get("name", city),
        "temperature_celsius": round(temperature, 1),
        "conditions": conditions,
        "recommendation": recommendation,
    }


def search_restaurant_faqs(query: str) -> dict[str, Any]:
    """Searches restaurant FAQ text from settings and returns matching lines."""

    settings = get_settings()
    query_words = {
        word.strip().lower()
        for word in query.split()
        if word.strip()
    }
    faq_sentences = [
        sentence.strip()
        for sentence in settings.restaurant_faqs.split(".")
        if sentence.strip()
    ]

    matches = [
        sentence
        for sentence in faq_sentences
        if any(word in sentence.lower() for word in query_words)
    ]

    return {
        "query": query,
        "matches": matches,
        "answer": " ".join(matches) if matches else "No matching FAQ was found.",
    }


AVAILABLE_TOOLS = {
    "filter_menu": filter_menu,
    "get_dish_details": get_dish_details,
    "recommend_dishes": recommend_dishes,
    "calculate_bill": calculate_bill,
    "get_weather_recommendation": get_weather_recommendation,
    "search_restaurant_faqs": search_restaurant_faqs,
}
