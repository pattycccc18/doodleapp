import { NextResponse } from 'next/server';
import { getTopDrawings } from '@/lib/db';

export async function GET() {
  try {
    const drawings = getTopDrawings(50);
    return NextResponse.json({ drawings });
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}

