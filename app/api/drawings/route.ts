import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { createDrawing, getDrawingsByDate } from '@/lib/db';
import { getDateString } from '@/lib/utils';

export async function POST(request: Request) {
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
    const { imageData, prompt } = await request.json();
    const timezone = request.headers.get('timezone') || undefined;
    const date = getDateString(timezone);

    if (!imageData || !prompt) {
      return NextResponse.json(
        { error: 'Image data and prompt are required' },
        { status: 400 }
      );
    }

    const drawing = createDrawing(decoded.userId, imageData, prompt, date);

    return NextResponse.json({ drawing });
  } catch (error) {
    console.error('Drawing submission error:', error);
    return NextResponse.json(
      { error: 'Failed to submit drawing' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const timezone = request.headers.get('timezone') || undefined;
    const date = getDateString(timezone);
    const drawings = getDrawingsByDate(date);
    
    return NextResponse.json({ drawings });
  } catch (error) {
    console.error('Drawings fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch drawings' },
      { status: 500 }
    );
  }
}

