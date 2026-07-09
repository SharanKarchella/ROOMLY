import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';
import {
  checkRenderAllowance,
  deductCredits,
  refundCredits,
  CREDITS_PER_RENDER,
} from '@/lib/credits';
import { renderProvider } from '@/lib/render-provider/replicate';
import { isAppUploadUrl } from '@/lib/s3';
import { STYLES, ROOM_TYPES } from '@/lib/styles-data';

const MAX_PROMPT_LENGTH = 500;

function getIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    '0.0.0.0'
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const { inputImageUrl, roomType, style, prompt } = body;

  // Validate required fields
  if (!inputImageUrl || typeof inputImageUrl !== 'string' || !isAppUploadUrl(inputImageUrl)) {
    return NextResponse.json({ error: 'inputImageUrl must be an uploaded image' }, { status: 400 });
  }
  if (!STYLES.find((s) => s.slug === style)) {
    return NextResponse.json({ error: 'Invalid style' }, { status: 400 });
  }
  if (!ROOM_TYPES.find((r) => r.slug === roomType)) {
    return NextResponse.json({ error: 'Invalid roomType' }, { status: 400 });
  }
  if (prompt != null && (typeof prompt !== 'string' || prompt.length > MAX_PROMPT_LENGTH)) {
    return NextResponse.json({ error: 'Invalid prompt' }, { status: 400 });
  }

  const strength = Number(body.strength ?? 0.7);
  if (!Number.isFinite(strength) || strength < 0 || strength > 1) {
    return NextResponse.json({ error: 'strength must be between 0 and 1' }, { status: 400 });
  }

  const numVariations = body.numVariations ?? 1;
  if (!Number.isInteger(numVariations) || numVariations < 1 || numVariations > 4) {
    return NextResponse.json({ error: 'numVariations must be 1–4' }, { status: 400 });
  }

  const { userId } = await auth();
  const ipAddress = getIp(req);

  // Look up internal user if Clerk userId exists
  let dbUser = null;
  if (userId) {
    dbUser = await prisma.user.findUnique({ where: { clerkId: userId } });
  }

  const { allowed, reason } = await checkRenderAllowance(dbUser?.id ?? null, ipAddress);
  if (!allowed) {
    const status = reason === 'insufficient_credits' ? 402 : 429;
    return NextResponse.json({ error: reason }, { status });
  }

  // Credit-backed renders (any paid plan, or a free user with purchased credits)
  // are HD and unwatermarked; everything else is the watermarked free tier.
  const usesCredits =
    !!dbUser && (dbUser.plan !== 'FREE' || dbUser.creditBalance >= CREDITS_PER_RENDER);
  const isFreeTier = !usesCredits;

  const render = await prisma.render.create({
    data: {
      userId: dbUser?.id ?? null,
      inputImageUrl,
      outputImageUrls: [],
      roomType,
      style,
      prompt: prompt ?? null,
      strength,
      numVariations,
      status: 'QUEUED',
      creditsUsed: usesCredits ? CREDITS_PER_RENDER : 0,
      isWatermarked: isFreeTier,
      isPublic: isFreeTier,
      ipAddress: dbUser ? null : ipAddress,
    },
  });

  // Deduct before starting the job — the conditional decrement is the real
  // balance check, so concurrent requests can't overspend.
  if (usesCredits && dbUser) {
    const deducted = await deductCredits(dbUser.id, render.id);
    if (!deducted) {
      await prisma.render.delete({ where: { id: render.id } });
      return NextResponse.json({ error: 'insufficient_credits' }, { status: 402 });
    }
  }

  const webhookSecret = process.env.RENDER_WEBHOOK_SECRET;
  if (!webhookSecret) {
    // The webhook endpoint rejects unsigned calls, so renders would hang in
    // PROCESSING forever — surface the misconfiguration loudly.
    console.warn('RENDER_WEBHOOK_SECRET is not set; provider callbacks will be rejected');
  }
  const webhookUrl = `${process.env.APP_URL}/api/webhooks/replicate${
    webhookSecret ? `?secret=${encodeURIComponent(webhookSecret)}` : ''
  }`;

  try {
    const job = await renderProvider.restyle({
      inputImageUrl,
      style,
      roomType,
      customPrompt: prompt,
      strength,
      numVariations,
      webhookUrl,
      renderId: render.id,
      isFreeTier,
    });

    await prisma.render.update({
      where: { id: render.id },
      data: { status: 'PROCESSING', providerJobId: job.providerJobId },
    });

    return NextResponse.json({ renderId: render.id, status: 'processing' });
  } catch (err) {
    await prisma.render.update({
      where: { id: render.id },
      data: { status: 'FAILED', errorMessage: (err as Error).message },
    });
    if (usesCredits && dbUser) {
      await refundCredits(dbUser.id, render.id);
    }
    return NextResponse.json({ error: 'Failed to start render' }, { status: 500 });
  }
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!dbUser) return NextResponse.json({ renders: [] });

  const renders = await prisma.render.findMany({
    where: { userId: dbUser.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      inputImageUrl: true,
      outputImageUrls: true,
      roomType: true,
      style: true,
      status: true,
      isWatermarked: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ renders });
}
