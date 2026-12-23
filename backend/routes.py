"""Defines API routes for the MenuMind AI FastAPI backend."""

from fastapi import APIRouter, HTTPException

from rag import generate_answer
from orders import create_order, get_order
from schemas import ChatRequest, ChatResponse, Order, OrderRequest, VisionRequest, VisionResponse
from tools import (
    get_dish_details,
    get_restaurant,
    get_restaurants,
    menu_items_for_restaurant,
    public_dish_payload,
)
from vision import identify_dish


router = APIRouter(tags=["chat"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Returns a simple health check response for local testing."""

    return {"status": "ok", "service": "MenuMind AI"}


@router.get("/restaurants")
def restaurants() -> dict[str, list[dict[str, str]]]:
    """Returns all restaurants available in menu data."""

    return {"restaurants": get_restaurants()}


@router.get("/restaurants/{restaurant_id}")
def restaurant_details(restaurant_id: str) -> dict[str, str]:
    """Returns one restaurant by ID."""

    restaurant = get_restaurant(restaurant_id)

    if restaurant is None:
        raise HTTPException(status_code=404, detail="Restaurant was not found.")

    return restaurant


@router.get("/restaurants/{restaurant_id}/menu")
def restaurant_menu(restaurant_id: str) -> dict[str, object]:
    """Returns menu items for one restaurant."""

    restaurant = get_restaurant(restaurant_id)

    if restaurant is None:
        raise HTTPException(status_code=404, detail="Restaurant was not found.")

    items = [public_dish_payload(item) for item in menu_items_for_restaurant(restaurant_id)]

    return {
        **restaurant,
        "count": len(items),
        "items": items,
    }


@router.get("/restaurants/{restaurant_id}/dishes/{dish_id}")
def restaurant_dish(restaurant_id: str, dish_id: str) -> dict[str, object]:
    """Returns dish details scoped to one restaurant."""

    restaurant = get_restaurant(restaurant_id)

    if restaurant is None:
        raise HTTPException(status_code=404, detail="Restaurant was not found.")

    result = get_dish_details(restaurant_id=restaurant_id, dish_id=dish_id)

    if not result["found"]:
        raise HTTPException(status_code=404, detail="Dish was not found for this restaurant.")

    return public_dish_payload(result["item"])


@router.post("/orders", response_model=Order, status_code=201)
def place_order(request: OrderRequest) -> Order:
    """Records an order for a restaurant, priced from the menu."""

    if get_restaurant(request.restaurant_id) is None:
        raise HTTPException(status_code=404, detail="Restaurant was not found.")

    try:
        order = create_order(
            restaurant_id=request.restaurant_id,
            items=[line.model_dump() for line in request.items],
            table=request.table,
            note=request.note,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except OSError as exc:
        raise HTTPException(status_code=500, detail="The order couldn't be saved. Please try again.") from exc

    return Order(**order)


@router.get("/orders/{order_id}", response_model=Order)
def order_details(order_id: str) -> Order:
    """Returns one recorded order by its ID."""

    order = get_order(order_id)
    if order is None:
        raise HTTPException(status_code=404, detail="Order was not found.")
    return Order(**order)


@router.post("/vision/identify", response_model=VisionResponse)
def vision_identify(request: VisionRequest) -> VisionResponse:
    """Identifies a dish photo against the given restaurant's menu."""

    if get_restaurant(request.restaurant_id) is None:
        raise HTTPException(status_code=404, detail="Restaurant was not found.")

    try:
        return VisionResponse(**identify_dish(request.image_base64, request.restaurant_id))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="MenuMind couldn't analyse that photo right now.",
        ) from exc


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    """Receives a user question and returns a RAG-grounded menu answer."""

    try:
        history = [message.model_dump() for message in request.history]
        reply = generate_answer(
            question=request.message,
            history=history,
            restaurant_id=request.restaurant_id,
        )
        return ChatResponse(reply=reply)
    except LookupError as exc:
        # KeyError/IndexError are LookupErrors too, but those are bugs, not a missing restaurant.
        if type(exc) is not LookupError:
            raise HTTPException(
                status_code=500,
                detail="MenuMind AI could not generate a response right now.",
            ) from exc
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail="Menu data is not available.") from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="MenuMind AI could not generate a response right now.",
        ) from exc
