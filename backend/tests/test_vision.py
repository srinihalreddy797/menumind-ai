"""Dish photo matching: input validation and strict handling of model answers (no real API calls)."""

import base64
import json

import pytest

import vision

# Smallest valid PNG (1x1 transparent pixel).
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)
PNG_B64 = base64.b64encode(PNG).decode()


class FakeClient:
    def __init__(self, answer):
        self.answer = answer
        self.calls = []
        self.interactions = self

    def create(self, **kwargs):
        self.calls.append(kwargs)
        text = self.answer if isinstance(self.answer, str) else json.dumps(self.answer)
        return type("Interaction", (), {"output_text": text})()


@pytest.fixture(autouse=True)
def clear_cache():
    vision._cache.clear()


def use_fake(monkeypatch, answer):
    fake = FakeClient(answer)
    monkeypatch.setattr(vision, "_create_client", lambda: fake)
    return fake


ANSWER = {"is_food": True, "observed": "a plate", "reason": "r", "confidence": "high", "alternative": "none"}


@pytest.mark.parametrize(
    "payload, message",
    [
        ("%%%not-base64%%%", "couldn't be read"),
        (base64.b64encode(b"plain text, not an image").decode(), "JPEG, PNG or WebP"),
        ("A" * (vision.MAX_IMAGE_BYTES * 2), "too large"),
    ],
)
def test_bad_uploads_are_rejected(payload, message):
    with pytest.raises(ValueError, match=message):
        vision.decode_image(payload)


def test_data_url_prefix_is_accepted():
    data, mime = vision.decode_image("data:image/png;base64," + PNG_B64)
    assert (data, mime) == (PNG, "image/png")


def test_valid_match_and_request_shape(monkeypatch):
    fake = use_fake(monkeypatch, {**ANSWER, "best_match": "chicken-biryani"})
    result = vision.identify_dish(PNG_B64, "restaurant_101")

    assert result["match"]["dish_id"] == "chicken-biryani"
    assert result["confidence"] == "high"
    request = fake.calls[0]
    enum = request["response_format"]["schema"]["properties"]["best_match"]["enum"]
    assert enum == ["paneer-tikka", "chicken-biryani", "masala-dosa", "fresh-lime-juice", "none"]
    assert request["input"][0]["content"][1]["type"] == "image"


@pytest.mark.parametrize(
    "answer",
    [
        {**ANSWER, "best_match": "lobster-thermidor"},  # invented dish
        {**ANSWER, "best_match": "veg-hakka-noodles"},  # another restaurant's dish
        {**ANSWER, "is_food": False, "best_match": "masala-dosa"},  # not food
        {**ANSWER, "best_match": "none", "confidence": "low"},
    ],
)
def test_untrustworthy_answers_become_no_match(monkeypatch, answer):
    use_fake(monkeypatch, answer)
    result = vision.identify_dish(PNG_B64, "restaurant_101")
    assert result["match"] is None
    assert result["confidence"] is None


def test_malformed_model_output_is_an_error(monkeypatch):
    use_fake(monkeypatch, "not json")
    with pytest.raises(RuntimeError):
        vision.identify_dish(PNG_B64, "restaurant_101")


def test_same_photo_is_served_from_cache(monkeypatch):
    first = use_fake(monkeypatch, {**ANSWER, "best_match": "masala-dosa"})
    vision.identify_dish(PNG_B64, "restaurant_101")
    second = use_fake(monkeypatch, {**ANSWER, "best_match": "paneer-tikka"})
    assert vision.identify_dish(PNG_B64, "restaurant_101")["match"]["dish_id"] == "masala-dosa"
    assert len(first.calls) == 1 and len(second.calls) == 0
