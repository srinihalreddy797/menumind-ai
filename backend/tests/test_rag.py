"""RAG behaviours that need no Gemini call: deterministic answers, rate-limit messaging, answer cache."""

import rag


def test_spicy_question_is_answered_from_menu_without_gemini(no_gemini):
    reply = rag.generate_answer("show me spicy dishes", restaurant_id="restaurant_101")
    assert "Chicken Biryani" in reply
    assert "Masala Dosa" not in reply


def test_follow_up_uses_conversation_history(no_gemini):
    history = [
        {"role": "user", "content": "Which dishes are vegetarian?"},
        {"role": "assistant", "content": "**Paneer Tikka - Rs 330**\n**Veg Hakka Noodles - Rs 260**"},
    ]
    reply = rag.generate_answer("Which one of these is the cheapest?", history, "restaurant_202")
    assert "Veg Hakka Noodles" in reply
    assert "Paneer Tikka" not in reply


def test_rate_limit_becomes_customer_safe_message():
    error = type("RateLimitError", (Exception,), {"status_code": 429})()
    assert "usage limit" in str(rag._gemini_failure(error, "fallback"))
    assert str(rag._gemini_failure(Exception("boom"), "fallback")) == "fallback"


def test_answer_cache_normalises_question_and_scopes_restaurant():
    key = rag._answer_cache_key("Is it smoky?", [], "restaurant_202")
    assert key == rag._answer_cache_key("  is it SMOKY? ", [], "restaurant_202")
    assert key != rag._answer_cache_key("Is it smoky?", [], "restaurant_101")

    rag._answer_cache.clear()
    assert rag._answer_cache_get(key) is None
    rag._answer_cache_put(key, "cached")
    assert rag._answer_cache_get(key) == "cached"

    stored_at, value = rag._answer_cache[key]
    rag._answer_cache[key] = (stored_at - rag._ANSWER_CACHE_TTL_SECONDS - 1, value)
    assert rag._answer_cache_get(key) is None  # expired
