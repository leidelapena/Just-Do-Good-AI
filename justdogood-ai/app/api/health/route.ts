// app/api/health/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    app: 'JustDoGood AI',
    timestamp: new Date().toISOString(),
    providers: {
      openai: !!process.env.OPENAI_API_KEY,
      anthropic: !!process.env.ANTHROPIC_API_KEY,
      together: !!process.env.TOGETHER_API_KEY,
    },
    features: {
      webSearch: !!process.env.SERPER_API_KEY,
      database: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    },
  });
}
