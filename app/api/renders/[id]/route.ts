import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { userId } = await auth();

  const render = await prisma.render.findUnique({
    where: { id },
    select: {
      id: true,
      userId: true,
      inputImageUrl: true,
      outputImageUrls: true,
      roomType: true,
      style: true,
      status: true,
      isWatermarked: true,
      errorMessage: true,
      createdAt: true,
    },
  });

  if (!render) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  // Allow access if: anonymous render (no userId) or owner
  if (render.userId) {
    const dbUser = userId
      ? await prisma.user.findUnique({ where: { clerkId: userId } })
      : null;
    if (!dbUser || dbUser.id !== render.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  return NextResponse.json(render);
}
