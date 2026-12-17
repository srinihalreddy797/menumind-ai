"""Handles Gemini chat responses and Gemini tool calling for MenuMind AI."""

from __future__ import annotations

import json
from typing import Any

from google import genai

from config import get_settings
from tools import AVAILABLE_TOOLS


MODEL_NAME = "gemini-3.5-flash-lite"


SYSTEM_INSTRUCTIONS = (
    "You are MenuMind AI, a helpful restaurant assistant. "
    "Answer restaurant menu questions clearly and politely. "
    "Help with dish details, recommendations, dietary preferences, spice levels, "
    "prices, ingredients, allergens, and restaurant FAQs. "
    "Do not mention bill totals, GST, split payments, discounts, or weather-based "
    "recommendations unless those features are part of the current chat flow."
)


TOOL_DECLARATIONS = [
    {
        "type": "function",
        "name": "calculate_bill",
        "description": "Calculates subtotal, GST, discount, total bill, and split bill amount.",
        "parameters": {
            "type": "object",
            "properties": {
                "subtotal": {
                    "type": "number",
                    "description": "The bill amount before GST and discount.",
                },
                "gst_percent": {
                    "type": "number",
                    "description": "The GST percentage to apply.",
                },
                "discount_percent": {
                    "type": "number",
                    "description": "The discount percentage to subtract.",
                },
                "split_count": {
                    "type": "integer",
                    "description": "The number of people splitting the bill.",
                },
            },
            "required": ["subtotal"],
        },
    },
    {
        "type": "function",
        "name": "get_weather_recommendation",
        "description": "Gets current weather for a city and recommends soup, juice, snacks, or a meal.",
        "parameters": {
            "type": "object",
            "properties": {
                "city": {
                    "type": "string",
                    "description": "The city name for current weather.",
                },
            },
            "required": ["city"],
        },
    },
    {
        "type": "function",
        "name": "search_restaurant_faqs",
        "description": "Searches restaurant FAQ information for policies, hours, delivery, and menu details.",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "The user's restaurant FAQ question.",
                },
            },
            "required": ["query"],
        },
    },
]


def _create_client() -> genai.Client:
    """Creates a Gemini client using the API key from .env."""

    settings = get_settings()

    if not settings.google_gemini_api_key:
        raise ValueError("GOOGLE_GEMINI_API_KEY is missing from the .env file.")

    return genai.Client(api_key=settings.google_gemini_api_key)


def _build_prompt(message: str, history: list[dict[str, str]] | None) -> str:
    """Builds one prompt string from system instructions, history, and the new message."""

    conversation_lines = [f"System: {SYSTEM_INSTRUCTIONS}"]

    for chat_message in history or []:
        role = chat_message.get("role", "user").title()
        content = chat_message.get("content", "")
        conversation_lines.append(f"{role}: {content}")

    conversation_lines.append(f"User: {message}")

    return "\n".join(conversation_lines)


def _extract_function_calls(interaction: Any) -> list[Any]:
    """Collects every function call requested by Gemini in the current turn."""

    return [
        step
        for step in getattr(interaction, "steps", [])
        if getattr(step, "type", None) == "function_call"
    ]


def _run_tool(function_call: Any) -> dict[str, Any]:
    """Runs one local Python tool requested by Gemini."""

    tool_name = function_call.name
    tool_arguments = function_call.arguments or {}
    tool_function = AVAILABLE_TOOLS.get(tool_name)

    if tool_function is None:
        return {
            "error": f"Unknown tool requested: {tool_name}",
        }

    try:
        return {
            "tool_name": tool_name,
            "result": tool_function(**tool_arguments),
        }
    except Exception as exc:
        return {
            "tool_name": tool_name,
            "error": str(exc),
        }


def get_chat_response(message: str, history: list[dict[str, str]] | None = None) -> str:
    """Gets a final chatbot response, allowing Gemini to call tools automatically."""

    client = _create_client()
    prompt = _build_prompt(message, history)
    interaction_history = [
        {
            "type": "user_input",
            "content": [{"type": "text", "text": prompt}],
        }
    ]

    interaction = client.interactions.create(
        model=MODEL_NAME,
        store=False,
        input=interaction_history,
        tools=TOOL_DECLARATIONS,
    )

    function_calls = _extract_function_calls(interaction)

    if not function_calls:
        return interaction.output_text

    for step in interaction.steps:
        interaction_history.append(step.model_dump())

    for function_call in function_calls:
        tool_result = _run_tool(function_call)
        interaction_history.append(
            {
                "type": "function_result",
                "name": function_call.name,
                "call_id": function_call.id,
                "result": [
                    {
                        "type": "text",
                        "text": json.dumps(tool_result),
                    }
                ],
            }
        )

    final_interaction = client.interactions.create(
        model=MODEL_NAME,
        store=False,
        input=interaction_history,
        tools=TOOL_DECLARATIONS,
    )

    return final_interaction.output_text
