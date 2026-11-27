"""Records guest orders. Prices always come from the menu, never from the client."""

from __future__ import annotations

import base64
import json
import os
import re
import secrets
import tempfile
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from tools import menu_items_for_restaurant


BASE_DIR = Path(__file__).resolve().parent
ORDERS_FILE = BASE_DIR / "data" / "orders.json"

MAX_LINES = 30
MAX_QUANTITY = 20
MAX_NOTE_LENGTH = 300
TABLE_PATTERN = re.compile(r"^[A-Za-z0-9-]{1,8}$")
ORDER_ID_PATTERN = re.compile(r"^MM-[A-Z2-7]{8}$")

_lock = threading.Lock()


def _load_orders() -> list[dict[str, Any]]:
    if not ORDERS_FILE.exists():
        return []
    with ORDERS_FILE.open("r", encoding="utf-8") as file:
        data = json.load(file)
    return data if isinstance(data, list) else []


def _save_orders(orders: list[dict[str, Any]]) -> None:
    """Writes atomically: a crash mid-write can never leave a half-written file."""

    ORDERS_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_path = tempfile.mkstemp(dir=ORDERS_FILE.parent, prefix=".orders-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(orders, file, ensure_ascii=False, indent=2)
        os.replace(temp_path, ORDERS_FILE)
    except BaseException:
        Path(temp_path).unlink(missing_ok=True)
        raise


def _new_order_id(existing: set[str]) -> str:
    """Short, unguessable, unambiguous ID (base32: no 0/O or 1/I confusion)."""

    while True:
        order_id = "MM-" + base64.b32encode(secrets.token_bytes(5)).decode("ascii")
        if order_id not in existing:
            return order_id


def create_order(
    restaurant_id: str,
    items: list[dict[str, Any]],
    table: str | None = None,
    note: str | None = None,
) -> dict[str, Any]:
    """Validates an order against the real menu, prices it, and records it."""

    menu = {item.get("dish_id"): item for item in menu_items_for_restaurant(restaurant_id)}
    if not menu:
        raise ValueError("This restaurant isn't taking orders through MenuMind.")

    # Merge repeated dishes and validate quantities.
    quantities: dict[str, int] = {}
    for line in items:
        dish_id = str(line.get("dish_id") or "")
        quantity = line.get("quantity")
        if dish_id not in menu:
            raise ValueError("One of the dishes isn't on this restaurant's menu any more.")
        if not isinstance(quantity, int) or isinstance(quantity, bool) or not 1 <= quantity <= MAX_QUANTITY:
            raise ValueError(f"Quantities must be between 1 and {MAX_QUANTITY}.")
        quantities[dish_id] = quantities.get(dish_id, 0) + quantity
        if quantities[dish_id] > MAX_QUANTITY:
            raise ValueError(f"Quantities must be between 1 and {MAX_QUANTITY}.")

    if not quantities:
        raise ValueError("The order is empty.")
    if len(quantities) > MAX_LINES:
        raise ValueError(f"An order can have at most {MAX_LINES} different dishes.")

    clean_table = (table or "").strip() or None
    if clean_table and not TABLE_PATTERN.match(clean_table):
        raise ValueError("Table numbers can only use letters, numbers and dashes.")

    clean_note = (note or "").strip() or None
    if clean_note and len(clean_note) > MAX_NOTE_LENGTH:
        raise ValueError(f"Notes can be at most {MAX_NOTE_LENGTH} characters.")

    lines = []
    for dish_id, quantity in quantities.items():
        dish = menu[dish_id]
        price = dish.get("price")
        if not isinstance(price, (int, float)):
            raise ValueError(f"{dish.get('name')} doesn't have a price on the menu, so it can't be ordered here.")
        lines.append(
            {
                "dish_id": dish_id,
                "name": dish.get("name"),
                "unit_price": price,
                "quantity": quantity,
                "line_total": round(price * quantity, 2),
            }
        )

    any_dish = next(iter(menu.values()))
    with _lock:
        orders = _load_orders()
        order = {
            "order_id": _new_order_id({o.get("order_id") for o in orders}),
            "restaurant_id": any_dish.get("restaurant_id"),
            "restaurant_name": any_dish.get("restaurant_name"),
            "table": clean_table,
            "note": clean_note,
            "items": lines,
            "item_count": sum(line["quantity"] for line in lines),
            "subtotal": round(sum(line["line_total"] for line in lines), 2),
            "currency": "INR",
            "status": "received",
            "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        orders.append(order)
        _save_orders(orders)

    return order


def get_order(order_id: str) -> dict[str, Any] | None:
    """Returns one recorded order, or None."""

    if not ORDER_ID_PATTERN.match(order_id):
        return None
    with _lock:
        return next((o for o in _load_orders() if o.get("order_id") == order_id), None)
