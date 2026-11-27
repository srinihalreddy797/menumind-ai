"""Menu filtering: numeric spice bands and normalized diet labels."""

import pytest

from tools import filter_menu, get_dish_details, get_restaurants


def names(**kwargs):
    return sorted(item["name"] for item in filter_menu(**kwargs)["items"])


def test_restaurants_are_derived_from_menu():
    ids = [r["restaurant_id"] for r in get_restaurants()]
    assert ids == ["restaurant_101", "restaurant_202"]


@pytest.mark.parametrize(
    "level, expected",
    [
        ("spicy", ["Chicken Biryani"]),  # 8/10
        ("medium", ["Paneer Tikka"]),  # 6/10
        ("mild", ["Masala Dosa"]),  # 3/10
        ("none", ["Fresh Lime Juice"]),  # 0/10
        ("8", ["Chicken Biryani"]),  # exact numeric level still works
    ],
)
def test_spice_words_map_to_numeric_ranges(level, expected):
    assert names(restaurant_id="restaurant_101", spice_level=level) == expected


@pytest.mark.parametrize("label", ["veg", "vegetarian", "Veg", "pure veg"])
def test_vegetarian_aliases(label):
    assert names(restaurant_id="restaurant_101", diet_type=label) == [
        "Fresh Lime Juice",
        "Masala Dosa",
        "Paneer Tikka",
    ]


@pytest.mark.parametrize("label", ["non-veg", "non vegetarian", "nonveg", "non-vegetarian"])
def test_non_vegetarian_aliases(label):
    assert names(diet_type=label) == ["Chicken Biryani", "Chicken Biryani", "Grilled Fish Lemon Herb"]


def test_vegan_excludes_dairy_and_animal_ingredients():
    assert names(vegan=True) == ["Fresh Lime Juice", "Masala Dosa", "Veg Hakka Noodles"]


def test_allergen_and_price_filters_combine():
    assert names(restaurant_id="restaurant_101", allergens_to_avoid=["dairy"], max_price=200) == [
        "Fresh Lime Juice",
        "Masala Dosa",
    ]


def test_dish_lookup_is_scoped_to_restaurant():
    assert get_dish_details(dish_id="chicken-biryani", restaurant_id="restaurant_202")["item"]["price"] == 420
    assert get_dish_details(dish_id="masala-dosa", restaurant_id="restaurant_202")["found"] is False
