import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
];

const MAX_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const projectId = formData.get('projectId') as string;
    const documentType = formData.get('type') as string;

    if (!file || !projectId) {
      return NextResponse.json(
        { error: 'Missing file or projectId' },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: 'File too large (max 50MB)' },
        { status: 400 }
      );
    }

    // Store file in MinIO/S3 (placeholder - implement with actual client)
    const bytes = await file.arrayBuffer();
    const storageKey = `projects/${projectId}/${Date.now()}_${file.name}`;

    // Create document record
    const document = await prisma.document.create({
      data: {
        projectId,
        filename: file.name,
        type: documentType === 'PROCESS_ROUTE'
          ? 'PROCESS_ROUTE'
          : documentType === 'PROCESS_CARD'
          ? 'PROCESS_CARD'
          : documentType === 'EQUIPMENT_LIST'
          ? 'EQUIPMENT_LIST'
          : 'OTHER',
        storageKey,
        status: 'PENDING',
      },
    });

    // TODO: Trigger async parsing via background job (BullMQ/Redis)
    // For now, return the document record immediately

    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    console.error('Upload failed:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}
