import { prisma } from '@/lib/db';
import type { Plan } from '@/app/generated/prisma';

export const CREDITS_PER_RENDER = 1;
export const FREE_DAILY_LIMIT = 6;

export const MONTHLY_CREDITS: Record<Plan, number> = {
  FREE: 0,
  STARTER: 150,
  PRO: 600,
  STUDIO: 2000,
};

export async function checkRenderAllowance(
  userId: string | null,
  ipAddress: string | null
): Promise<{ allowed: boolean; reason?: string }> {
  if (!userId) {
    // Anonymous user: check IP-based daily limit
    if (!ipAddress) return { allowed: false, reason: 'rate_limit' };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const count = await prisma.render.count({
      where: { userId: null, ipAddress, createdAt: { gte: today } },
    });

    if (count >= FREE_DAILY_LIMIT) {
      return { allowed: false, reason: 'daily_limit' };
    }
    return { allowed: true };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { allowed: false, reason: 'user_not_found' };

  // Purchased credits (packs or leftover subscription credits) always take
  // priority — a FREE-plan user who bought a pack renders like a paid user.
  if (user.creditBalance >= CREDITS_PER_RENDER) {
    return { allowed: true };
  }

  if (user.plan === 'FREE') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const count = await prisma.render.count({
      where: { userId, createdAt: { gte: today } },
    });
    if (count >= FREE_DAILY_LIMIT) {
      return { allowed: false, reason: 'daily_limit' };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: 'insufficient_credits' };
}

/**
 * Deducts credits with the balance guard and decrement in one conditional
 * UPDATE, so concurrent renders can't spend the same credit twice.
 * Returns false when the balance is insufficient.
 */
export async function deductCredits(userId: string, renderId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: userId, creditBalance: { gte: CREDITS_PER_RENDER } },
      data: { creditBalance: { decrement: CREDITS_PER_RENDER } },
    });
    if (updated.count === 0) return false;

    await tx.creditTransaction.create({
      data: {
        userId,
        delta: -CREDITS_PER_RENDER,
        reason: 'render_spend',
        metadata: { renderId },
      },
    });
    return true;
  });
}

export async function refundCredits(userId: string, renderId: string): Promise<void> {
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { creditBalance: { increment: CREDITS_PER_RENDER } },
    }),
    prisma.creditTransaction.create({
      data: {
        userId,
        delta: CREDITS_PER_RENDER,
        reason: 'render_refund',
        metadata: { renderId },
      },
    }),
  ]);
}

export async function grantCredits(
  userId: string,
  amount: number,
  reason: string,
  stripeEventId?: string
): Promise<void> {
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { creditBalance: { increment: amount } },
    }),
    prisma.creditTransaction.create({
      data: { userId, delta: amount, reason, stripeEventId },
    }),
  ]);
}
