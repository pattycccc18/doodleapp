import { NextResponse } from 'next/server';
import { getOrCreateDailyPrompt } from '@/lib/db';
import { getDateString } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const timezone = request.headers.get('timezone') || undefined;
    const date = getDateString(timezone);
    const dailyPrompt = getOrCreateDailyPrompt(date);
    
    return NextResponse.json({ prompt: dailyPrompt.prompt, date });
  } catch (error) {
    console.error('Prompt fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch prompt' },
      { status: 500 }
    );
  }
}

