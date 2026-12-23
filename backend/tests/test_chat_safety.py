"""Regression tests for allergy safety, question routing, price parsing and tool scoping."""

import re
from types import SimpleNamespace

import pytest

import rag

R101, R202 = "restaurant_101", "restaurant_202"


def dishes(question, restaurant_id, *history):
    """Dish names in a deterministic (non-Gemini) answer."""

    messages = [{"role": "user", "content": text} for text in history]
    reply = rag.generate_answer(question, messages, restaurant_id)
    return set(re.findall(r"\*\*(.+?) - Rs", reply))


@pytest.mark.parametrize(
    "question",
    [
        "I have a dairy allergy, show me vegetarian dishes",
        "dairy-free vegetarian dishes",
        "non-dairy vegetarian dishes",
        "I'm allergic to milk, show vegetarian dishes",
        "I\u2019m lactose intolerant, show vegetarian dishes",
        "vegetarian dishes that don\u2019t contain dairy",
    ],
)
def test_dairy_allergy_phrasings_never_return_paneer(no_gemini, question):
    assert dishes(question, R101) == {"Masala Dosa", "Fresh Lime Juice"}


@pytest.mark.parametrize(
    "question",
    [
        "vegetarian, allergic to gluten and dairy",
        "vegetarian without gluten or dairy",
        "vegetarian, no gluten, soy or dairy",
        "gluten and dairy free vegetarian food",
    ],
)
def test_every_allergen_in_a_list_is_avoided(no_gemini, question):
    assert dishes(question, R202) == set()


def test_allergy_and_diet_survive_into_later_messages(no_gemini):
    assert "Paneer Tikka" not in dishes("show me vegetarian dishes", R101, "I am allergic to dairy")
    assert "Veg Hakka Noodles" not in dishes("something under 300", R202, "I'm allergic to soy")
    assert dishes("show me spicy dishes", R101, "I am vegetarian") == set()
    # An explicit change of mind still wins.
    assert dishes("show me non-veg dishes", R101, "I am vegetarian") == {"Chicken Biryani"}


def test_saying_you_have_no_allergy_filters_nothing(no_gemini):
    for question in ("I'm not allergic to dairy, show vegetarian dishes", "no dairy allergy, vegetarian dishes"):
        assert "Paneer Tikka" in dishes(question, R101), question


def test_untracked_allergen_is_disclosed(no_gemini):
    reply = rag.generate_answer("vegetarian dishes, allergic to peanuts", restaurant_id=R101)
    assert "peanut" in reply.lower() and "staff" in reply.lower()


def test_allergy_answers_warn_about_cross_contamination(no_gemini):
    reply = rag.generate_answer("vegetarian dishes, no dairy", restaurant_id=R101)
    assert "cross-contamination" in reply
    assert "cross-contamination" not in rag.generate_answer("vegetarian dishes", restaurant_id=R101)


def test_mustard_allergy_checks_ingredients(no_gemini):
    assert "Masala Dosa" not in dishes("allergic to mustard, vegetarian dishes", R101)


@pytest.mark.parametrize(
    "question, restaurant_id, dish",
    [
        ("Is the veg hakka noodles spicy?", R202, "Veg Hakka Noodles"),
        ("Is paneer tikka vegetarian?", R101, "Paneer Tikka"),
        ("Is paneer tikka vegan?", R101, "Paneer Tikka"),
        ("Does the chicken biryani contain dairy?", R202, "Chicken Biryani"),
        ("How much is the chicken biryani?", R202, "Chicken Biryani"),
    ],
)
def test_question_about_one_dish_answers_about_that_dish(no_gemini, question, restaurant_id, dish):
    assert dishes(question, restaurant_id) == {dish}


def test_dish_card_lists_allergens(no_gemini):
    assert "Allergens listed: dairy" in rag.generate_answer("Is paneer tikka vegan?", restaurant_id=R101)


def test_meat_requests_match_the_meat_asked_for(no_gemini):
    assert dishes("Do you have fish?", R101) == set()
    assert dishes("show me chicken dishes", R202) == {"Chicken Biryani"}
    assert dishes("chicken or fish dishes", R202) == {"Chicken Biryani", "Grilled Fish Lemon Herb"}
    assert dishes("I'm allergic to fish, show me chicken", R202) == {"Chicken Biryani"}
    assert dishes("I don't eat meat, what is under 500?", R202) == {"Paneer Tikka", "Veg Hakka Noodles"}
    assert "Paneer Tikka" in dishes("vegetarian dishes", R202, "show me chicken")


def test_curly_apostrophe_is_understood(no_gemini):
    constraints = rag.extract_preference_constraints(None, "I don\u2019t like spicy food", R101)
    assert constraints["spice_level"] == "mild"


@pytest.mark.parametrize(
    "question, low, high",
    [
        ("dishes under Rs 1,000", None, 1000),
        ("dishes under \u20b9300, vegetarian", None, 300),
        ("dishes between 200 and 300", 200, 300),
        ("Do you deliver within 5 km?", None, None),
        ("ready within 30 minutes", None, None),
        ("a table for at least 4 people", None, None),
        ("under 500 calories", None, None),
    ],
)
def test_price_parsing(question, low, high):
    constraints = rag.extract_preference_constraints(None, question, R101)
    assert (constraints["min_price"], constraints["max_price"]) == (low, high)


def test_follow_up_without_allergen(no_gemini):
    history = [{"role": "assistant", "content": "Paneer Tikka, Masala Dosa"}]
    reply = rag.generate_answer("which ones have no dairy?", history, R101)
    assert "Masala Dosa" in reply and "Paneer Tikka" not in reply


def call_tool(name, arguments, *history):
    constraints = rag.extract_preference_constraints(
        [{"role": "user", "content": text} for text in history], "hello", R101
    )
    return rag._run_menu_tool(SimpleNamespace(name=name, arguments=arguments), constraints, R101)


def test_dish_details_tool_works_with_active_preferences():
    result = call_tool("get_dish_details", {"dish_name": "Masala Dosa"}, "I am vegetarian")
    assert result["result"]["found"] is True


def test_gemini_cannot_switch_restaurant_or_drop_an_allergy():
    items = call_tool("filter_menu", {"restaurant_id": R202})["result"]["items"]
    assert {item["restaurant_id"] for item in items} == {R101}

    items = call_tool("filter_menu", {"allergens_to_avoid": ["soy"]}, "allergic to dairy")["result"]["items"]
    assert "Paneer Tikka" not in {item["name"] for item in items}


def test_chat_restaurant_id_is_validated_and_case_insensitive(client):
    ask = lambda rid: client.post("/chat", json={"message": "tell me about paneer tikka", "restaurant_id": rid})
    assert "Rs 280" in ask("RESTAURANT_101").json()["reply"]
    assert ask("nope").status_code == 404


@pytest.mark.parametrize(
    "question",
    [
        "I have an allergy to dairy, veg dishes",
        "allergic to: dairy, show veg dishes",
        "my allergy is dairy. show veg dishes",
        "dairy makes me sick, show veg dishes",
        "nothing with dairy please, veg only",
        "veg dishes please, dairy is a serious allergy for me",
    ],
)
def test_loosely_worded_dairy_allergies(no_gemini, question):
    assert dishes(question, R101) == {"Masala Dosa", "Fresh Lime Juice"}


def test_allergies_to_a_list(no_gemini):
    assert dishes("I have allergies to soy and gluten", R202) == {
        "Chicken Biryani", "Paneer Tikka", "Grilled Fish Lemon Herb",
    }


def test_allergy_does_not_exclude_a_different_requested_food(no_gemini):
    assert dishes("I'm allergic to dairy, show me fish", R202) == {"Grilled Fish Lemon Herb"}


def test_unrecognised_allergy_is_not_answered_with_an_unwarned_list(monkeypatch):
    def reached_gemini():
        raise RuntimeError("asked Gemini")

    monkeypatch.setattr(rag, "_create_client", reached_gemini)
    with pytest.raises(RuntimeError, match="asked Gemini"):
        rag.generate_answer("I'm allergic to kiwi, veg dishes", restaurant_id=R101)
    with pytest.raises(RuntimeError, match="asked Gemini"):
        rag.generate_answer("veg dishes", [{"role": "user", "content": "I'm allergic to kiwi"}], R101)
    # No allergy at all is an ordinary question.
    assert "Paneer Tikka" in rag.generate_answer("no allergies, veg dishes", restaurant_id=R101)


def test_asking_which_dishes_contain_an_allergen(no_gemini):
    assert dishes("which vegetarian dishes have dairy?", R101) == {"Paneer Tikka"}


def test_exclusion_followed_by_an_allergy_keeps_both(no_gemini):
    constraints = rag.extract_preference_constraints(None, "no onion, dairy allergy", R101)
    assert constraints["allergens_to_avoid"] == ["dairy"]
    assert "onion" in constraints["ingredients_to_avoid"]


def test_dish_card_warns_when_it_contains_the_guests_allergen(no_gemini):
    history = [{"role": "user", "content": "I'm allergic to dairy"}]
    for reply in (
        rag.generate_answer("is the paneer tikka safe for a dairy allergy?", restaurant_id=R101),
        rag.generate_answer("tell me about paneer tikka", history, R101),
    ):
        assert "Warning: Paneer Tikka contains dairy" in reply
    assert "Warning" not in rag.generate_answer("tell me about masala dosa", history, R101)
    assert "cross-contamination" in rag.generate_answer("tell me about masala dosa", history, R101)


def test_opening_hours_and_delivery_reach_gemini(monkeypatch):
    prompts = []

    class Interactions:
        def create(self, **kwargs):
            prompts.append(kwargs["input"][0]["content"][0]["text"])
            return SimpleNamespace(steps=[], output_text="ok")

    monkeypatch.setattr(rag, "_create_client", lambda: SimpleNamespace(interactions=Interactions()))
    monkeypatch.setattr(rag, "search_menu", lambda *args, **kwargs: [])
    rag._answer_cache.clear()
    for question in ("What are your opening hours?", "Do you deliver within 5 km?"):
        assert rag.generate_answer(question, restaurant_id=R101) == "ok"
    rag._answer_cache.clear()

    assert len(prompts) == 2
    for prompt in prompts:
        assert "10 AM to 10 PM" in prompt and "Available within 5 km" in prompt


def test_default_restaurant_info_names_no_dishes():
    from config import Settings

    assert "tomato soup" not in Settings.model_fields["restaurant_faqs"].default.lower()


@pytest.mark.parametrize(
    "question",
    ["What goes well with the Chicken Biryani?", "Is there anything milder than the Veg Hakka Noodles?"],
)
def test_words_inside_a_dish_name_are_not_filters(question):
    constraints = rag.extract_preference_constraints(None, question, R202)
    assert not rag._has_filter_constraints(constraints)


@pytest.mark.parametrize(
    "question",
    [
        "Tell me more about the Paneer Tikka.",
        "How spicy is the Paneer Tikka?",
        "Which allergens are in the Paneer Tikka?",
        "How much does the Paneer Tikka cost?",
    ],
)
def test_dish_fact_buttons_need_no_gemini(no_gemini, question):
    assert dishes(question, R101) == {"Paneer Tikka"}


def test_dish_name_does_not_hide_other_filters():
    constraints = rag.extract_preference_constraints(None, "chicken biryani without onion under 400", R101)
    assert constraints["max_price"] == 400
    assert "onion" in constraints["ingredients_to_avoid"]
