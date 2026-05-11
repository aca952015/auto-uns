export type EntityType =
  | 'ENTERPRISE'
  | 'SITE'
  | 'AREA'
  | 'UNIT'
  | 'EQUIPMENT_MODULE'
  | 'CONTROL_MODULE';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'MODIFIED';
export type ModelStatus = 'DRAFT' | 'REVIEWING' | 'PUBLISHED' | 'ARCHIVED';

export interface ISA95Entity {
  id: string;
  entityType: EntityType;
  name: string;
  equipmentId?: string;
  parentId?: string;
  attributes: Record<string, unknown>;
  confidence: number;
  reviewStatus: ReviewStatus;
  provenance?: {
    sourceDocumentId: string;
    pageNumber?: number;
    textSnippet: string;
    extractionMethod: string;
    promptVersion: string;
  };
}

export interface FactoryModel {
  id: string;
  name: string;
  version: number;
  status: ModelStatus;
  entities: ISA95Entity[];
}

export const entityTypeLabels: Record<EntityType, string> = {
  ENTERPRISE: '企业',
  SITE: '工厂/园区',
  AREA: '区域/车间',
  UNIT: '生产线/装置',
  EQUIPMENT_MODULE: '设备模块',
  CONTROL_MODULE: '控制模块',
};

export const reviewStatusLabels: Record<ReviewStatus, string> = {
  PENDING: '待审阅',
  APPROVED: '已确认',
  REJECTED: '已拒绝',
  MODIFIED: '已修正',
};
