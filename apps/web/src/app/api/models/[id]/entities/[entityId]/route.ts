import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; entityId: string } }
) {
  try {
    const body = await request.json();

    // Verify the entity belongs to this model
    const entity = await prisma.iSA95Entity.findFirst({
      where: {
        id: params.entityId,
        modelId: params.id,
      },
    });

    if (!entity) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 });
    }

    const updated = await prisma.iSA95Entity.update({
      where: { id: params.entityId },
      data: {
        name: body.name,
        equipmentId: body.equipmentId,
        entityType: body.entityType,
        attributes: body.attributes,
        reviewStatus: body.reviewStatus,
        parentId: body.parentId,
        confidence: body.confidence ?? entity.confidence,
      },
    });

    // Record correction if value changed
    if (body.name !== entity.name || JSON.stringify(body.attributes) !== JSON.stringify(entity.attributes)) {
      await prisma.correction.create({
        data: {
          entityId: params.entityId,
          field: 'attributes',
          originalValue: JSON.stringify(entity.attributes),
          correctedValue: JSON.stringify(body.attributes),
          reason: 'wrong_value',
          reviewerId: 'system', // TODO: use actual user ID from auth
          documentId: entity.modelId,
        },
      });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Failed to update entity:', error);
    return NextResponse.json(
      { error: 'Failed to update entity' },
      { status: 500 }
    );
  }
}
