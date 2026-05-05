// app/api/conversations/[id]/messages/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getConversationMessages } from '@/lib/supabase';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const messages = await getConversationMessages(params.id);
    return NextResponse.json({ messages });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}
