import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const industry = searchParams.get('industry') || undefined;
    const status = searchParams.get('status') || undefined;
    const unitType = searchParams.get('unitType') || undefined;

    const templates = await prisma.unitTemplate.findMany({
      where: {
        ...(industry && { industry }),
        ...(status && { status: status as any }),
        ...(unitType && { unitType }),
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error('Failed to fetch templates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch templates' },
      { status: 500 }
    );
  }
}
