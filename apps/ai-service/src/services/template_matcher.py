import json
from dataclasses import dataclass

import structlog

from src.services.llm_client import LLMClient

logger = structlog.get_logger()


@dataclass
class TemplateMatchResult:
    unit_type: str | None
    template_code: str | None
    confidence: float
    reasoning: str


class TemplateMatcher:
    """Match parsed document text to the best-fitting UnitTemplate."""

    def __init__(self, llm_client: LLMClient):
        self.llm_client = llm_client
        self._templates_cache: list[dict] = []

    def update_cache(self, templates: list[dict]) -> None:
        """Refresh in-memory template cache from DB."""
        self._templates_cache = [
            {
                "code": t.get("code"),
                "name": t.get("name"),
                "unitType": t.get("unitType"),
                "description": t.get("description"),
            }
            for t in templates
            if t.get("status") == "ACTIVE"
        ]
        logger.info("template_cache_updated", count=len(self._templates_cache))

    async def match(self, document_text: str) -> TemplateMatchResult:
        """Classify document and match to best template."""
        if not self._templates_cache:
            logger.warning("no_templates_in_cache")
            return TemplateMatchResult(
                unit_type=None,
                template_code=None,
                confidence=0.0,
                reasoning="No active templates available",
            )

        # Build classification prompt
        template_list = "\n".join(
            f"- {t['code']}: {t['name']} ({t['unitType']})"
            for t in self._templates_cache
        )

        prompt = f"""You are an industrial document classification expert.

Given a Chinese petrochemical document, identify the unit type from the available templates.

Available templates:
{template_list}

Document content (first 3000 chars):
{document_text[:3000]}

Output STRICT JSON:
{{
  "unitType": "DISTILLATION|FCC|HYDROCRACKING|ETHYLENE_CRACKING|UNKNOWN",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation in Chinese"
}}

Rules:
1. If the document clearly belongs to one unit type, return it with high confidence (>0.8)
2. If ambiguous or mixed content, return UNKNOWN with low confidence (<0.5)
3. Base your decision on equipment names, process descriptions, and technical parameters
"""

        try:
            response = await self.llm_client.chat_completion(
                messages=[
                    {
                        "role": "system",
                        "content": "You classify Chinese petrochemical documents into unit types. Output only valid JSON.",
                    },
                    {"role": "user", "content": prompt},
                ],
                model="gpt-4o-mini",  # cheaper/faster for classification
                temperature=0.1,
                response_format={"type": "json_object"},
            )

            parsed = json.loads(response["content"])
            unit_type = parsed.get("unitType", "UNKNOWN")
            confidence = float(parsed.get("confidence", 0.0))
            reasoning = parsed.get("reasoning", "")

            # Map unitType to template code
            template_code = None
            if unit_type != "UNKNOWN" and confidence >= 0.5:
                for t in self._templates_cache:
                    if t["unitType"] == unit_type:
                        template_code = t["code"]
                        break

            logger.info(
                "template_matched",
                unit_type=unit_type,
                template_code=template_code,
                confidence=confidence,
            )

            return TemplateMatchResult(
                unit_type=unit_type if unit_type != "UNKNOWN" else None,
                template_code=template_code,
                confidence=confidence,
                reasoning=reasoning,
            )

        except Exception as e:
            logger.error("template_match_failed", error=str(e))
            return TemplateMatchResult(
                unit_type=None,
                template_code=None,
                confidence=0.0,
                reasoning=f"Match failed: {str(e)}",
            )
