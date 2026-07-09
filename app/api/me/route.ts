import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ user: null });

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: {
      id: true,
      email: true,
      name: true,
      plan: true,
      planStatus: true,
      creditBalance: true,
      stripeCustomerId: true,
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          plan: true,
          status: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
          priceId: true,
        },
      },
    },
  });

  if (!user) return NextResponse.json({ user: null });

  const activeSubscription = user.subscriptions[0] ?? null;

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      planStatus: user.planStatus,
      creditBalance: user.creditBalance,
      hasBillingAccount: !!user.stripeCustomerId,
      subscription: activeSubscription,
    },
  });
}
