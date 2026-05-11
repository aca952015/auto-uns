export const ISA95EntitySchema = {
  type: 'object',
  required: ['entityType', 'name'],
  properties: {
    entityType: {
      type: 'string',
      enum: ['ENTERPRISE', 'SITE', 'AREA', 'UNIT', 'EQUIPMENT_MODULE', 'CONTROL_MODULE'],
    },
    name: { type: 'string' },
    equipmentId: { type: 'string', nullable: true },
    parentId: { type: 'string', nullable: true },
    attributes: {
      type: 'object',
      properties: {
        manufacturer: { type: 'string', nullable: true },
        model: { type: 'string', nullable: true },
        capacity: { type: 'string', nullable: true },
        material: { type: 'string', nullable: true },
        pressureRating: { type: 'string', nullable: true },
        temperatureRating: { type: 'string', nullable: true },
        powerRating: { type: 'string', nullable: true },
        flowRate: { type: 'string', nullable: true },
        dimensions: { type: 'string', nullable: true },
        weight: { type: 'string', nullable: true },
        installationDate: { type: 'string', nullable: true },
        commissioningDate: { type: 'string', nullable: true },
      },
      additionalProperties: true,
    },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
  },
} as const;

export const ISA95ExtractionSchema = {
  type: 'object',
  required: ['entities'],
  properties: {
    entities: {
      type: 'array',
      items: ISA95EntitySchema,
    },
    relationships: {
      type: 'array',
      items: {
        type: 'object',
        required: ['parentEquipmentId', 'childEquipmentId'],
        properties: {
          parentEquipmentId: { type: 'string' },
          childEquipmentId: { type: 'string' },
          relationshipType: {
            type: 'string',
            enum: ['CONTAINS', 'CONNECTS_TO', 'CONTROLS'],
          },
        },
      },
    },
  },
} as const;

export type ISA95EntitySchemaType = typeof ISA95EntitySchema;
export type ISA95ExtractionSchemaType = typeof ISA95ExtractionSchema;
