import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { downloadToBuffer, uploadBuffer, outputKey } from '@/lib/s3';
import { applyWatermark, processHd } from '@/lib/watermark';

function verifyWebhookSecret(provided: string | null): boolean {
  const expected = process.env.RENDER_WEBHOOK_SECRET;
  // Fail closed: an unset secret must not open the endpoint to forged
  // callbacks that could mark renders done or trigger arbitrary downloads.
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Only fetch outputs from Replicate's delivery CDN — the URL comes from a
// webhook body, so anything else would let a caller point us at internal hosts.
function isAllowedOutputUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'replicate.delivery' || url.hostname.endsWith('.replicate.delivery'))
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!verifyWebhookSecret(req.nextUrl.searchParams.get('secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const renderId = req.nextUrl.searchParams.get('renderId');
  if (!renderId) return NextResponse.json({ error: 'Missing renderId' }, { status: 400 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const render = await prisma.render.findUnique({ where: { id: renderId } });
  if (!render) return NextResponse.json({ error: 'Render not found' }, { status: 404 });

  // Already processed
  if (render.status === 'DONE' || render.status === 'FAILED') {
    return NextResponse.json({ ok: true });
  }

  const { status, output, error } = body;

  if (status === 'failed' || status === 'canceled' || error) {
    await prisma.render.update({
      where: { id: renderId },
      data: {
        status: 'FAILED',
        errorMessage: typeof error === 'string' ? error : 'Provider error',
      },
    });
    return NextResponse.json({ ok: true });
  }

  if (status !== 'succeeded') {
    return NextResponse.json({ ok: true });
  }

  let rawUrls: string[] = [];
  if (Array.isArray(output)) {
    rawUrls = output.filter((u): u is string => typeof u === 'string');
  } else if (typeof output === 'string') {
    rawUrls = [output];
  }
  rawUrls = rawUrls.filter(isAllowedOutputUrl);

  if (rawUrls.length === 0) {
    await prisma.render.update({
      where: { id: renderId },
      data: { status: 'FAILED', errorMessage: 'No output from provider' },
    });
    return NextResponse.json({ ok: true });
  }

  try {
    const storedUrls: string[] = [];

    for (let i = 0; i < rawUrls.length; i++) {
      const rawBuffer = await downloadToBuffer(rawUrls[i]);

      let finalBuffer: Buffer;
      let key: string;

      if (render.isWatermarked) {
        finalBuffer = await applyWatermark(rawBuffer);
        key = outputKey(renderId, i, true);
      } else {
        finalBuffer = await processHd(rawBuffer);
        key = outputKey(renderId, i, false);
      }

      const storedUrl = await uploadBuffer(finalBuffer, key, 'image/jpeg');
      storedUrls.push(storedUrl);
    }

    await prisma.render.update({
      where: { id: renderId },
      data: { status: 'DONE', outputImageUrls: storedUrls },
    });
  } catch (err) {
    await prisma.render.update({
      where: { id: renderId },
      data: { status: 'FAILED', errorMessage: (err as Error).message },
    });
  }

  return NextResponse.json({ ok: true });
}
