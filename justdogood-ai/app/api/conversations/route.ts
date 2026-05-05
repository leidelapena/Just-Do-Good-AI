// app/api/conversations/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashIP, getClientIP } from '@/lib/hash';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const ip = getClientIP(req);
  const ipHash = hashIP(ip);

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');

  const query = supabaseAdmin
    .from('conversations')
    .select('id, title, model_provider, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(50);

  if (userId) {
    query.eq('user_id', userId);
  } else {
    query.eq('ip_hash', ipHash);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ conversations: data ?? [] });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await supabaseAdmin.from('messages').delete().eq('conversation_id', id);
  await supabaseAdmin.from('conversations').delete().eq('id', id);

  return NextResponse.json({ success: true });
}
