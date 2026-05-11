import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { documentId, modelId } = await request.json();

    if (!documentId) {
      return NextResponse.json(
        { error: 'Missing documentId' },
        { status: 400 }
      );
    }

    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    // Create extraction job record
    const extraction = await prisma.extractionResult.create({
      data: {
        documentId,
        modelId: modelId || null,
        rawOutput: {},
        parsedEntities: [],
        confidence: 0,
        status: 'PENDING',
      },
    });

    // TODO: Queue async extraction job via Redis/BullMQ
    // The job will:
    // 1. Call AI service to parse document
    // 2. Call LLM to extract ISA-95 entities
    // 3. Validate JSON schema
    // 4. Store results
    // 5. Update document status

    return NextResponse.json({
      extractionId: extraction.id,
      status: 'QUEUED',
      message: 'Extraction job queued',
    });
  } catch (error) {
    console.error('Extraction request failed:', error);
    return NextResponse.json(
      { error: 'Failed to queue extraction' },
      { status: 500 }
    );
  }
}
