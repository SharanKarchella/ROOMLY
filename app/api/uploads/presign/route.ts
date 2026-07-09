import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createUploadPresignUrl } from '@/lib/s3';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic'];
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { contentType, contentLength } = body ?? {};

  if (!contentType || !ALLOWED_TYPES.includes(contentType)) {
    return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 });
  }

  if (typeof contentLength !== 'number' || contentLength > MAX_BYTES || contentLength <= 0) {
    return NextResponse.json({ error: 'Invalid file size' }, { status: 400 });
  }

  const { userId } = await auth();
  void userId; // optional — anonymous uploads allowed

  const { uploadUrl, key, fileUrl } = await createUploadPresignUrl(contentType, contentLength);

  return NextResponse.json({ uploadUrl, key, fileUrl });
}
