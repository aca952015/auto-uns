import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const model = await prisma.factoryModel.findUnique({
      where: { id: params.id },
      include: {
        entities: {
          orderBy: { createdAt: 'asc' },
        },
        project: true,
      },
    });

    if (!model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    return NextResponse.json(model);
  } catch (error) {
    console.error('Failed to load model:', error);
    return NextResponse.json(
      { error: 'Failed to load model' },
      { status: 500 }
    );
  }
}
