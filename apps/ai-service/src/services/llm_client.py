import json
import os
from typing import Any

import httpx
import structlog
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

logger = structlog.get_logger()


class LLMClient:
    def __init__(
        self,
        openai_api_key: str | None = None,
        anthropic_api_key: str | None = None,
        default_model: str = "gpt-4o",
    ):
        self.openai_key = openai_api_key or os.getenv("OPENAI_API_KEY")
        self.anthropic_key = anthropic_api_key or os.getenv("ANTHROPIC_API_KEY")
        self.default_model = default_model
        self.openai_base = "https://api.openai.com/v1"
        self.anthropic_base = "https://api.anthropic.com/v1"

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        retry=retry_if_exception_type((httpx.HTTPError, json.JSONDecodeError)),
    )
    async def chat_completion(
        self,
        messages: list[dict[str, str]],
        model: str | None = None,
        temperature: float = 0.1,
        response_format: dict[str, str] | None = None,
    ) -> dict[str, Any]:
        model = model or self.default_model

        if model.startswith("claude-") and self.anthropic_key:
            return await self._anthropic_chat(messages, model, temperature)
        elif self.openai_key:
            return await self._openai_chat(messages, model, temperature, response_format)
        else:
            raise RuntimeError("No API key configured for LLM")

    async def _openai_chat(
        self,
        messages: list[dict[str, str]],
        model: str,
        temperature: float,
        response_format: dict[str, str] | None,
    ) -> dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {self.openai_key}",
            "Content-Type": "application/json",
        }

        payload: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
        }

        if response_format:
            payload["response_format"] = response_format

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.openai_base}/chat/completions",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

            return {
                "content": data["choices"][0]["message"]["content"],
                "model": data["model"],
                "usage": data.get("usage", {}),
            }

    async def _anthropic_chat(
        self,
        messages: list[dict[str, str]],
        model: str,
        temperature: float,
    ) -> dict[str, Any]:
        headers = {
            "x-api-key": self.anthropic_key,
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01",
        }

        # Separate system message if present
        system = None
        chat_messages = []
        for msg in messages:
            if msg.get("role") == "system":
                system = msg.get("content")
            else:
                chat_messages.append(msg)

        payload: dict[str, Any] = {
            "model": model,
            "messages": chat_messages,
            "temperature": temperature,
            "max_tokens": 4096,
        }

        if system:
            payload["system"] = system

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.anthropic_base}/messages",
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

            content = ""
            for block in data.get("content", []):
                if block.get("type") == "text":
                    content += block.get("text", "")

            return {
                "content": content,
                "model": data["model"],
                "usage": data.get("usage", {}),
            }
