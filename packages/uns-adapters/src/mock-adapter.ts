import type { FactoryModel } from '@uns/shared-types';
import type { AdapterConfig, ValidationResult, UNSAdapter, PublishResult } from './types';

export class MockUNSAdapter implements UNSAdapter {
  readonly name = 'MockUNS';
  readonly type = 'mock' as const;
  private connected = false;
  private config: AdapterConfig | null = null;
  private publishedModels: FactoryModel[] = [];

  async connect(config: AdapterConfig): Promise<void> {
    this.config = config;
    this.connected = true;
    console.log(`[MockUNS] Connected to ${config.endpoint}`);
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    console.log('[MockUNS] Disconnected');
  }

  async publish(model: FactoryModel): Promise<void> {
    if (!this.connected) {
      throw new Error('MockUNS adapter not connected');
    }

    const validation = this.validate(model);
    if (!validation.valid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }

    this.publishedModels.push(model);
    console.log(`[MockUNS] Published model: ${model.name} (v${model.version}) with ${model.entities.length} entities`);
  }

  validate(model: FactoryModel): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check for duplicate equipment IDs
    const equipmentIds = new Set<string>();
    for (const entity of model.entities) {
      if (entity.equipmentId) {
        if (equipmentIds.has(entity.equipmentId)) {
          errors.push(`Duplicate equipment ID: ${entity.equipmentId}`);
        }
        equipmentIds.add(entity.equipmentId);
      }
    }

    // Check for parent-child cycles
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (entityId: string, entityMap: Map<string, typeof model.entities[0]>): boolean => {
      visited.add(entityId);
      recursionStack.add(entityId);

      const entity = entityMap.get(entityId);
      if (entity?.parentId) {
        if (!visited.has(entity.parentId)) {
          if (hasCycle(entity.parentId, entityMap)) return true;
        } else if (recursionStack.has(entity.parentId)) {
          return true;
        }
      }

      recursionStack.delete(entityId);
      return false;
    };

    const entityMap = new Map(model.entities.map(e => [e.id, e]));
    for (const entity of model.entities) {
      if (!visited.has(entity.id)) {
        if (hasCycle(entity.id, entityMap)) {
          errors.push(`Cycle detected in entity hierarchy involving ${entity.id}`);
        }
      }
    }

    // Warn about unreviewed entities
    const unreviewed = model.entities.filter(e => e.reviewStatus === 'PENDING');
    if (unreviewed.length > 0) {
      warnings.push(`${unreviewed.length} entities have not been reviewed`);
    }

    // Warn about low confidence
    const lowConfidence = model.entities.filter(e => e.confidence < 0.7);
    if (lowConfidence.length > 0) {
      warnings.push(`${lowConfidence.length} entities have confidence < 0.7`);
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  getPublishedModels(): FactoryModel[] {
    return [...this.publishedModels];
  }

  getLastPublished(): FactoryModel | undefined {
    return this.publishedModels[this.publishedModels.length - 1];
  }

  clear(): void {
    this.publishedModels = [];
  }
}
