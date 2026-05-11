export interface ISA95Entity {
  id: string;
  entityType: 'ENTERPRISE' | 'SITE' | 'AREA' | 'UNIT' | 'EQUIPMENT_MODULE' | 'CONTROL_MODULE';
  name: string;
  equipmentId?: string;
  parentId?: string;
  attributes: Record<string, unknown>;
  confidence: number;
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MODIFIED';
}

export interface FactoryModel {
  id: string;
  projectId: string;
  name: string;
  version: number;
  status: 'DRAFT' | 'REVIEWING' | 'PUBLISHED' | 'ARCHIVED';
  entities: ISA95Entity[];
  createdAt: string;
  updatedAt: string;
}

export interface ExtractionResult {
  id: string;
  documentId: string;
  rawOutput: unknown;
  parsedEntities: ISA95Entity[];
  confidence: number;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string;
}

export interface Provenance {
  entityId: string;
  sourceDocumentId: string;
  pageNumber?: number;
  tableIndex?: number;
  cellCoordinates?: string;
  paragraphIndex?: number;
  textSnippet: string;
  extractionMethod: 'llm' | 'template' | 'manual';
  promptVersion: string;
}

export interface Correction {
  entityId: string;
  field: string;
  originalValue: string;
  correctedValue: string;
  reason: 'wrong_value' | 'missing' | 'hallucination' | 'format_error';
  reviewerId: string;
  documentId: string;
  timestamp: string;
}

export interface DocumentParseResult {
  text: string;
  tables: Array<{
    page: number;
    headers: string[];
    rows: string[][];
  }>;
  pages: Array<{
    pageNumber: number;
    text: string;
  }>;
}

export interface UNSAdapterConfig {
  name: string;
  type: 'mqtt' | 'rest' | 'opcua';
  endpoint: string;
  credentials?: Record<string, string>;
}

export interface UNSAdapter {
  name: string;
  connect(config: UNSAdapterConfig): Promise<void>;
  publish(model: FactoryModel): Promise<void>;
  validate(model: FactoryModel): { valid: boolean; errors: string[] };
}
