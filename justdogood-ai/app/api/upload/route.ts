// app/api/upload/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { readFile } from '@/lib/tools';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await readFile(buffer, file.type, file.name);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ content: result.data, filename: file.name });
  } catch (err) {
    console.error('[upload/route] error:', err);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
