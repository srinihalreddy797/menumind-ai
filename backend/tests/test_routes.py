"""HTTP contract of the public API (FastAPI TestClient, no external calls)."""


def test_health(client):
    assert client.get("/health").json() == {"status": "ok", "service": "MenuMind AI"}


def test_restaurant_menu_and_dish(client):
    menu = client.get("/restaurants/restaurant_101/menu").json()
    assert menu["restaurant_name"] == "Spice Junction" and menu["count"] == 4

    dish = client.get("/restaurants/restaurant_202/dishes/chicken-biryani").json()
    assert dish["price"] == 420 and dish["allergens"] == []

    assert client.get("/restaurants/nope/menu").status_code == 404
    assert client.get("/restaurants/restaurant_202/dishes/masala-dosa").status_code == 404


def test_chat_contract_unchanged(client):
    response = client.post(
        "/chat", json={"message": "Which dishes are vegetarian?", "restaurant_id": "restaurant_101", "history": []}
    )
    assert response.status_code == 200
    assert set(response.json()) == {"reply"}


def test_cors_allows_the_web_app(client):
    response = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_order_round_trip(client, orders_file):
    created = client.post(
        "/orders",
        json={"restaurant_id": "restaurant_101", "table": "4", "items": [{"dish_id": "masala-dosa", "quantity": 2}]},
    )
    assert created.status_code == 201
    order = created.json()
    assert order["subtotal"] == 380

    assert client.get(f"/orders/{order['order_id']}").json() == order
    assert client.get("/orders/MM-AAAAAAAA").status_code == 404


def test_order_validation_errors(client):
    assert client.post("/orders", json={"restaurant_id": "restaurant_999", "items": [{"dish_id": "x", "quantity": 1}]}).status_code == 404
    assert client.post("/orders", json={"restaurant_id": "restaurant_101", "items": []}).status_code == 422
    bad = client.post("/orders", json={"restaurant_id": "restaurant_101", "items": [{"dish_id": "lobster", "quantity": 1}]})
    assert bad.status_code == 400


def test_vision_rejects_bad_input_before_any_ai_call(client):
    response = client.post("/vision/identify", json={"restaurant_id": "restaurant_101", "image_base64": "bm90IGFuIGltYWdlIGF0IGFsbA=="})
    assert response.status_code == 400
    assert client.post("/vision/identify", json={"restaurant_id": "nope", "image_base64": "x" * 20}).status_code == 404


def test_restaurant_dish_media_is_served(client):
    # The dish's image_url must resolve; /restaurants/.../dishes/<file> would hit the dish API instead.
    dish = client.get("/restaurants/restaurant_101/dishes/chicken-biryani").json()
    assert dish["image_url"].startswith("/media/restaurant_101/dishes/")
    media = client.get(dish["image_url"])
    assert media.status_code == 200 and media.headers["content-type"].startswith("image/")
    assert client.get("/media/restaurant_101/dishes/missing.jpg").status_code == 404


def test_portion_is_optional_and_public(client):
    dish = client.get("/restaurants/restaurant_101/dishes/masala-dosa").json()
    assert dish["portion"] == ""  # not listed: never invented
