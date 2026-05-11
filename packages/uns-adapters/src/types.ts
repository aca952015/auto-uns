import type { FactoryModel } from '@uns/shared-types';

export interface AdapterConfig {
  name: string;
  type: 'mqtt' | 'rest' | 'opcua' | 'mock';
  endpoint: string;
  credentials?: Record<string, string>;
  options?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface UNSAdapter {
  readonly name: string;
  readonly type: AdapterConfig['type'];
  connect(config: AdapterConfig): Promise<void>;
  disconnect(): Promise<void>;
  publish(model: FactoryModel): Promise<void>;
  validate(model: FactoryModel): ValidationResult;
}

export interface PublishResult {
  success: boolean;
  adapterName: string;
  timestamp: string;
  error?: string;
  details?: Record<string, unknown>;
}
