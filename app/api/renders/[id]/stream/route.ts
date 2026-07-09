import { NextRequest } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const POLL_INTERVAL_MS = 1000;
const MAX_ATTEMPTS = 120; // ~2 min

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Same access rule as GET /api/renders/[id]: anonymous renders are open,
  // owned renders only stream to their owner.
  const render = await prisma.render.findUnique({
    where: { id },
    select: { userId: true },
  });
  if (!render) return new Response('Not found', { status: 404 });

  if (render.userId) {
    const { userId } = await auth();
    const dbUser = userId
      ? await prisma.user.findUnique({ where: { clerkId: userId } })
      : null;
    if (!dbUser || dbUser.id !== render.userId) {
      return new Response('Forbidden', { status: 403 });
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };
      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

      // enqueue throws once the client disconnects — that's our exit signal,
      // alongside req.signal for aborts that happen while we sleep.
      try {
        let finished = false;

        for (let attempts = 0; attempts < MAX_ATTEMPTS && !req.signal.aborted; attempts++) {
          const current = await prisma.render.findUnique({
            where: { id },
            select: {
              status: true,
              outputImageUrls: true,
              isWatermarked: true,
              errorMessage: true,
            },
          });

          if (!current) {
            send({ status: 'error', error: 'Render not found' });
            finished = true;
            break;
          }

          send({
            status: current.status.toLowerCase(),
            outputImageUrls: current.outputImageUrls,
            isWatermarked: current.isWatermarked,
            ...(current.errorMessage ? { error: current.errorMessage } : {}),
          });

          if (current.status === 'DONE' || current.status === 'FAILED') {
            finished = true;
            break;
          }

          await sleep(POLL_INTERVAL_MS);
        }

        if (!finished && !req.signal.aborted) {
          send({ status: 'timeout' });
        }
      } catch {
        // Client disconnected mid-send — nothing to clean up.
      }

      try {
        controller.close();
      } catch {
        // Already closed.
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
