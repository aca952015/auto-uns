from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class EntityType(str, Enum):
    ENTERPRISE = "ENTERPRISE"
    SITE = "SITE"
    AREA = "AREA"
    UNIT = "UNIT"
    EQUIPMENT_MODULE = "EQUIPMENT_MODULE"
    CONTROL_MODULE = "CONTROL_MODULE"


class ReviewStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    MODIFIED = "MODIFIED"


class ISA95Entity(BaseModel):
    entity_type: EntityType = Field(..., alias="entityType")
    name: str = Field(..., description="设备或区域名称")
    equipment_id: str | None = Field(None, alias="equipmentId", description="位号")
    parent_id: str | None = Field(None, alias="parentId")
    attributes: dict[str, Any] = Field(default_factory=dict)
    confidence: float = Field(0.0, ge=0.0, le=1.0)
    review_status: ReviewStatus = Field(ReviewStatus.PENDING, alias="reviewStatus")
    provenance: dict[str, Any] | None = Field(None, description="溯源信息")

    class Config:
        populate_by_name = True


class Relationship(BaseModel):
    parent_equipment_id: str = Field(..., alias="parentEquipmentId")
    child_equipment_id: str = Field(..., alias="childEquipmentId")
    relationship_type: str = Field("CONTAINS", alias="relationshipType")

    class Config:
        populate_by_name = True


class ExtractionResult(BaseModel):
    entities: list[ISA95Entity] = Field(default_factory=list)
    relationships: list[Relationship] = Field(default_factory=list)
    confidence: float = Field(0.0, ge=0.0, le=1.0)
    raw_output: dict[str, Any] | None = Field(None, alias="rawOutput")
    error: str | None = None

    class Config:
        populate_by_name = True


class Correction(BaseModel):
    entity_id: str = Field(..., alias="entityId")
    field: str
    original_value: str = Field(..., alias="originalValue")
    corrected_value: str = Field(..., alias="correctedValue")
    reason: str = Field(..., description="wrong_value | missing | hallucination | format_error")
    reviewer_id: str = Field(..., alias="reviewerId")
    document_id: str = Field(..., alias="documentId")
    timestamp: str

    class Config:
        populate_by_name = True
