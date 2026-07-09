import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { Navbar } from '@/components/Navbar';
import { AccountContent } from './AccountContent';

export const metadata: Metadata = { title: 'Account — Roomly' };

export default async function AccountPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: {
      plan: true,
      planStatus: true,
      creditBalance: true,
      stripeCustomerId: true,
      subscriptions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
          status: true,
          plan: true,
        },
      },
    },
  });

  const sub = user?.subscriptions[0] ?? null;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />
      <AccountContent
        plan={user?.plan ?? 'FREE'}
        planStatus={user?.planStatus ?? 'ACTIVE'}
        creditBalance={user?.creditBalance ?? 0}
        hasBillingAccount={!!user?.stripeCustomerId}
        subscription={
          sub
            ? {
                currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
                cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
                status: sub.status,
                plan: sub.plan,
              }
            : null
        }
      />
    </div>
  );
}
