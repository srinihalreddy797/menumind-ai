"""Orders: server-side pricing, validation, storage and concurrency."""

import json
import threading

import pytest

from orders import create_order, get_order


def line(dish_id, quantity=1):
    return {"dish_id": dish_id, "quantity": quantity}


def test_prices_come_from_menu_and_lines_merge(orders_file):
    order = create_order(
        "restaurant_101",
        [line("chicken-biryani", 2), line("masala-dosa"), {"dish_id": "chicken-biryani", "quantity": 1, "price": 1}],
        table="7",
        note="Less oil",
    )
    assert order["subtotal"] == 3 * 360 + 190
    assert order["item_count"] == 4
    assert [(i["dish_id"], i["quantity"]) for i in order["items"]] == [("chicken-biryani", 3), ("masala-dosa", 1)]
    assert order["status"] == "received"
    assert order["table"] == "7"
    assert get_order(order["order_id"]) == order
    assert json.loads(orders_file.read_text(encoding="utf-8"))[0]["order_id"] == order["order_id"]


@pytest.mark.parametrize(
    "items, kwargs, message",
    [
        ([line("veg-hakka-noodles")], {}, "isn't on this restaurant's menu"),  # other restaurant's dish
        ([line("lobster")], {}, "isn't on this restaurant's menu"),
        ([line("masala-dosa", 15), line("masala-dosa", 6)], {}, "between 1 and 20"),  # 21 after merging
        ([line("masala-dosa", 0)], {}, "between 1 and 20"),
        ([], {}, "empty"),
        ([line("masala-dosa")], {"table": "<b>"}, "Table numbers"),
        ([line("masala-dosa")], {"note": "x" * 301}, "at most 300"),
    ],
)
def test_invalid_orders_are_rejected(orders_file, items, kwargs, message):
    with pytest.raises(ValueError, match=message):
        create_order("restaurant_101", items, **kwargs)
    assert not orders_file.exists()


def test_unknown_or_malformed_order_ids(orders_file):
    assert get_order("MM-AAAAAAAA") is None
    assert get_order("../../etc/passwd") is None


def test_concurrent_orders_are_all_saved(orders_file):
    def place():
        create_order("restaurant_202", [line("paneer-tikka")])

    threads = [threading.Thread(target=place) for _ in range(20)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    saved = json.loads(orders_file.read_text(encoding="utf-8"))
    assert len(saved) == 20
    assert len({o["order_id"] for o in saved}) == 20
    assert not list(orders_file.parent.glob(".orders-*"))  # no leftover temp files
