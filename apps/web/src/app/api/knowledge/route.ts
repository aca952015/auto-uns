import { NextResponse } from 'next/server';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function GET() {
  try {
    const res = await fetch(`${AI_SERVICE_URL}/knowledge/stats`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`AI service returned ${res.status}`);
    }

    const stats = await res.json();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Failed to fetch knowledge stats:', error);
    // Return empty stats if AI service is unavailable
    return NextResponse.json({
      totalEntries: 0,
      documentCoverage: 0,
      byType: {},
    });
  }
}
