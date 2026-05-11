import json
from typing import Any

import structlog

from src.models.isa95_schema import EntityType, ExtractionResult, ISA95Entity, Relationship
from src.services.knowledge_base import KnowledgeBase
from src.services.llm_client import LLMClient
from src.services.template_matcher import TemplateMatcher

logger = structlog.get_logger()


def _build_base_prompt() -> str:
    return """You are an industrial data modeling expert specializing in ISA-95 physical asset hierarchy extraction from Chinese petrochemical documents."""


def _build_template_section(template: dict | None) -> str:
    if not template:
        return """Extract the following ISA-95 entity types with their attributes:
- Enterprise, Site, Area, Unit, EquipmentModule, ControlModule
- For each Equipment: equipmentId (位号), name, manufacturer, model, capacity, material, pressureRating, temperatureRating, powerRating, flowRate, dimensions, weight
- Parent-child relationships"""

    schemas = template.get("equipmentSchemas", [])
    naming = template.get("namingConventions", {})
    hierarchy = template.get("hierarchyRules", {})
    examples = template.get("fewShotExamples", [])

    lines = [f"UNIT TYPE: {template.get('unitType', 'UNKNOWN')}", ""]
    lines.append("TEMPLATE CONSTRAINTS:")
    lines.append("- Expected equipment types:")
    for s in schemas:
        attrs = ", ".join(s.get("expectedAttributes", []))
        lines.append(f"  • {s['type']} (code prefix: {s.get('codePrefix', '?')}): {s.get('description', '')}")
        lines.append(f"    Expected attributes: {attrs}")

    lines.append("")
    lines.append("NAMING CONVENTIONS:")
    lines.append(f"- Pattern: {naming.get('pattern', 'N/A')}")
    lines.append(f"- Description: {naming.get('description', 'N/A')}")
    for rule in naming.get("rules", []):
        lines.append(f"  • {rule}")
    lines.append(f"- Examples: {', '.join(naming.get('examples', []))}")

    lines.append("")
    lines.append("HIERARCHY RULES:")
    lines.append(f"- Expected levels: {' → '.join(hierarchy.get('levels', []))}")
    lines.append(f"- Every entity must have a parent except top-level {', '.join(hierarchy.get('rootTypes', []))}")

    if examples:
        lines.append("")
        lines.append("FEW-SHOT EXAMPLES:")
        for i, ex in enumerate(examples[:3], 1):
            lines.append(f"Example {i}:")
            lines.append(f"  Document: {ex.get('documentSnippet', '')}")
            ext = ex.get("extracted", {})
            lines.append(f"  Extracted: {json.dumps(ext, ensure_ascii=False, indent=2)}")

    return "\n".join(lines)


def _build_rag_section(contexts: list[dict]) -> str:
    if not contexts:
        return ""

    lines = ["SIMILAR HISTORICAL EXTRACTIONS:", ""]
    for i, ctx in enumerate(contexts[:5], 1):
        lines.append(f"[{i}] ({ctx['entryType']}, similarity={ctx['similarity']}):")
        lines.append(f"    {ctx['content']}")
        lines.append("")

    return "\n".join(lines)


def _build_output_schema() -> str:
    return """Output MUST be valid JSON matching this exact schema:
{
  "entities": [
    {
      "entityType": "UNIT|EQUIPMENT_MODULE|CONTROL_MODULE|ENTERPRISE|SITE|AREA",
      "name": "设备名称",
      "equipmentId": "位号（如 E-1201）",
      "parentId": null,
      "attributes": { "manufacturer": "", "model": "", "capacity": "" },
      "confidence": 0.95
    }
  ],
  "relationships": [
    {
      "parentEquipmentId": "",
      "childEquipmentId": "",
      "relationshipType": "CONTAINS|CONNECTS_TO|CONTROLS"
    }
  ]
}"""


def _build_rules(template: dict | None) -> str:
    rules = [
        "1. Equipment ID (位号) must be unique and follow naming conventions",
        "2. Every entity must have a parent except top-level Enterprise/Site",
        "3. If information is missing, use null, do not guess",
        "4. Confidence: rate 0.0-1.0 for each extracted field",
        "5. For Chinese documents, preserve original Chinese names in the 'name' field",
        "6. Only extract entities actually present in the document - do not hallucinate",
    ]

    if template:
        naming = template.get("namingConventions", {})
        rules.insert(1, f"1a. Equipment IDs MUST follow the naming convention: {naming.get('description', '')}")
        rules.insert(2, "1b. Only extract equipment types listed in the template schema")

    return "\n".join(rules)


def _validate_equipment_id(equipment_id: str, naming_conventions: dict | None) -> bool:
    """Validate equipmentId against template naming convention."""
    if not equipment_id or not naming_conventions:
        return True

    import re

    pattern = naming_conventions.get("pattern")
    if not pattern:
        return True

    try:
        return bool(re.match(pattern, equipment_id))
    except re.error:
        return True


class ExtractionPipeline:
    def __init__(
        self,
        llm_client: LLMClient,
        template_matcher: TemplateMatcher | None = None,
        knowledge_base: KnowledgeBase | None = None,
    ):
        self.llm_client = llm_client
        self.template_matcher = template_matcher
        self.knowledge_base = knowledge_base

    async def extract(
        self,
        text: str,
        document_type: str = "EQUIPMENT_LIST",
        document_id: str | None = None,
        template_id: str | None = None,
        template: dict | None = None,
        use_rag: bool = True,
    ) -> ExtractionResult:
        # 1. Template matching (if not provided)
        if not template and self.template_matcher:
            match_result = await self.template_matcher.match(text)
            if match_result.template_code and match_result.confidence >= 0.6:
                logger.info(
                    "auto_template_matched",
                    template_code=match_result.template_code,
                    confidence=match_result.confidence,
                )
                # NOTE: In real implementation, fetch template from DB here
                # For now, template must be passed in or we fall back to generic

        # 2. RAG context retrieval
        rag_contexts: list[dict] = []
        if use_rag and self.knowledge_base:
            unit_type = template.get("unitType") if template else None
            rag_contexts = await self.knowledge_base.retrieve_context(
                query_text=text[:1500],
                unit_type=unit_type,
                k=5,
            )

        # 3. Build prompt
        prompt = self._build_extraction_prompt(
            text=text,
            template=template,
            rag_contexts=rag_contexts,
        )

        # 4. LLM extraction
        messages = [
            {
                "role": "system",
                "content": "You are an expert in ISA-95 industrial data modeling. Extract structured data from Chinese petrochemical documents with high accuracy.",
            },
            {"role": "user", "content": prompt},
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

            # 5. Post-processing: validate against template
            if template:
                naming = template.get("namingConventions")
                schemas = template.get("equipmentSchemas", [])
                allowed_types = {s["type"] for s in schemas}

                for e in entities:
                    if e.equipment_id and naming:
                        if not _validate_equipment_id(e.equipment_id, naming):
                            logger.warning(
                                "naming_convention_violation",
                                equipment_id=e.equipment_id,
                                pattern=naming.get("pattern"),
                            )
                            e.confidence *= 0.8  # Penalize confidence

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

            result = ExtractionResult(
                entities=entities,
                relationships=valid_relationships,
                confidence=round(avg_confidence, 3),
                raw_output=parsed,
            )

            # 6. Async index to knowledge base
            if document_id and self.knowledge_base:
                try:
                    await self.knowledge_base.index_document(
                        document_id=document_id,
                        text=text,
                        extraction_result={
                            "entities": [e.model_dump(by_alias=True) for e in entities],
                            "relationships": [r.model_dump(by_alias=True) for r in valid_relationships],
                        },
                    )
                except Exception as e:
                    logger.warning("kb_index_failed", error=str(e), document_id=document_id)

            return result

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

    def _build_extraction_prompt(
        self,
        text: str,
        template: dict | None,
        rag_contexts: list[dict],
    ) -> str:
        parts = [
            _build_base_prompt(),
            "",
            f"Document type: {template.get('unitType', 'GENERIC') if template else 'GENERIC'}",
            "",
            _build_template_section(template),
            "",
            _build_rag_section(rag_contexts),
            "",
            _build_output_schema(),
            "",
            _build_rules(template),
            "",
            "Document content:",
            text[:12000],  # Truncated if too long
        ]

        if len(text) > 12000:
            parts.append("\n...[truncated]")

        return "\n".join(parts)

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
