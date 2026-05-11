import json
from typing import Any

import structlog

from src.models.isa95_schema import EntityType, ExtractionResult, ISA95Entity, Relationship
from src.services.llm_client import LLMClient

logger = structlog.get_logger()

ISA95_EXTRACTION_PROMPT = """You are an industrial data modeling expert specializing in ISA-95 physical asset hierarchy extraction from Chinese petrochemical documents.

Document type: {document_type}

Extract the following ISA-95 entity types with their attributes:
- Enterprise, Site, Area, Unit, EquipmentModule, ControlModule
- For each Equipment: equipmentId (位号), name, manufacturer, model, capacity, material, pressureRating, temperatureRating, powerRating, flowRate, dimensions, weight
- Parent-child relationships

Document content:
{text}

Output MUST be valid JSON matching this exact schema:
{{
  "entities": [
    {{
      "entityType": "UNIT|EQUIPMENT_MODULE|CONTROL_MODULE|...",
      "name": "设备名称",
      "equipmentId": "位号（如 E-1201）",
      "parentId": null,
      "attributes": {{ manufacturer: "", model: "", capacity: "" }},
      "confidence": 0.95
    }}
  ],
  "relationships": [
    {{
      "parentEquipmentId": "",
      "childEquipmentId": "",
      "relationshipType": "CONTAINS"
    }}
  ]
}}

Rules:
1. Equipment ID (位号) must be unique and follow Chinese petrochemical naming conventions (e.g., E-1201 for heat exchanger, R-1101 for reactor, P-1301 for pump)
2. Every entity must have a parent except top-level Enterprise/Site
3. If information is missing, use null, do not guess
4. Confidence: rate 0.0-1.0 for each extracted field
5. For Chinese documents, preserve original Chinese names in the "name" field
6. Only extract entities actually present in the document - do not hallucinate
"""


class ExtractionPipeline:
    def __init__(self, llm_client: LLMClient):
        self.llm_client = llm_client

    async def extract(
        self,
        text: str,
        document_type: str = "EQUIPMENT_LIST",
    ) -> ExtractionResult:
        # Truncate text if too long
        max_chars = 15000
        truncated_text = text[:max_chars]
        if len(text) > max_chars:
            truncated_text += "\n...[truncated]"
            logger.warning("text_truncated", original_length=len(text), truncated_to=max_chars)

        prompt = ISA95_EXTRACTION_PROMPT.format(
            document_type=document_type,
            text=truncated_text,
        )

        messages = [
            {
                "role": "system",
                "content": "You are an expert in ISA-95 industrial data modeling. Extract structured data from Chinese petrochemical documents with high accuracy.",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ]

        try:
            response = await self.llm_client.chat_completion(
                messages=messages,
                response_format={"type": "json_object"},
            )

            raw_content = response["content"]
            parsed = json.loads(raw_content)

            entities = self._parse_entities(parsed.get("entities", []))
            relationships = self._parse_relationships(parsed.get("relationships", []))

            # Calculate overall confidence
            avg_confidence = (
                sum(e.confidence for e in entities) / len(entities)
                if entities else 0.0
            )

            # Validate relationships
            equipment_ids = {e.equipment_id for e in entities if e.equipment_id}
            valid_relationships = [
                r for r in relationships
                if r.parent_equipment_id in equipment_ids and r.child_equipment_id in equipment_ids
            ]

            return ExtractionResult(
                entities=entities,
                relationships=valid_relationships,
                confidence=round(avg_confidence, 3),
                raw_output=parsed,
            )

        except json.JSONDecodeError as e:
            logger.error("json_parse_failed", error=str(e), content_preview=raw_content[:500])
            return ExtractionResult(
                entities=[],
                confidence=0.0,
                error=f"JSON parse failed: {str(e)}",
            )
        except Exception as e:
            logger.error("extraction_pipeline_failed", error=str(e))
            return ExtractionResult(
                entities=[],
                confidence=0.0,
                error=f"Extraction failed: {str(e)}",
            )

    def _parse_entities(self, raw_entities: list[dict[str, Any]]) -> list[ISA95Entity]:
        entities: list[ISA95Entity] = []
        seen_ids: set[str] = set()

        for raw in raw_entities:
            try:
                entity = ISA95Entity.model_validate(raw)

                # Deduplicate by equipment_id
                if entity.equipment_id:
                    if entity.equipment_id in seen_ids:
                        logger.warning(
                            "duplicate_equipment_id_skipped",
                            equipment_id=entity.equipment_id,
                        )
                        continue
                    seen_ids.add(entity.equipment_id)

                entities.append(entity)
            except Exception as e:
                logger.warning("entity_parse_failed", raw=raw, error=str(e))
                continue

        return entities

    def _parse_relationships(
        self, raw_relationships: list[dict[str, Any]]
    ) -> list[Relationship]:
        relationships: list[Relationship] = []

        for raw in raw_relationships:
            try:
                rel = Relationship.model_validate(raw)
                relationships.append(rel)
            except Exception as e:
                logger.warning("relationship_parse_failed", raw=raw, error=str(e))
                continue

        return relationships
