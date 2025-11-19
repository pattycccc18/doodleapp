import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { getUserDrawings } from '@/lib/db';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    const drawings = getUserDrawings(decoded.userId);

    return NextResponse.json({ drawings });
  } catch (error) {
    console.error('User drawings fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user drawings' },
      { status: 500 }
    );
  }
}

