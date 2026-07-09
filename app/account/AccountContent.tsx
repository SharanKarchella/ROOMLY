'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { CreditCard, Zap, Calendar, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Plan, PlanStatus } from '@/app/generated/prisma';

const MONTHLY_CREDITS: Record<Plan, number> = {
  FREE: 6,
  STARTER: 150,
  PRO: 600,
  STUDIO: 2000,
};

const PLAN_COLORS: Record<Plan, string> = {
  FREE: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  STARTER: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  PRO: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  STUDIO: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
};

interface Subscription {
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  status: string;
  plan: Plan;
}

interface AccountContentProps {
  plan: Plan;
  planStatus: PlanStatus;
  creditBalance: number;
  hasBillingAccount: boolean;
  subscription: Subscription | null;
}

export function AccountContent({
  plan,
  planStatus,
  creditBalance,
  hasBillingAccount,
  subscription,
}: AccountContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('checkout') === 'success') {
      toast.success('Subscription activated! Your credits have been added.');
      router.replace('/account');
    }
  }, [searchParams, router]);

  async function handlePortal() {
    setPortalLoading(true);
    try {
      const res = await fetch('/api/portal', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(data.url);
    } catch {
      toast.error('Failed to open billing portal. Please try again.');
      setPortalLoading(false);
    }
  }

  const monthlyLimit = MONTHLY_CREDITS[plan];
  const creditPct = plan === 'FREE' ? null : Math.min(100, Math.round((creditBalance / monthlyLimit) * 100));

  return (
    <main className="flex-1 py-16 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold font-heading text-foreground">Account</h1>

        {/* Plan card */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Current plan</h2>
            <div className="flex items-center gap-2">
              <Badge className={`${PLAN_COLORS[plan]} border-0 text-xs font-semibold`}>
                {plan}
              </Badge>
              {planStatus === 'PAST_DUE' && (
                <Badge className="bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 border-0 text-xs">
                  Past due
                </Badge>
              )}
              {planStatus === 'CANCELED' && (
                <Badge className="bg-stone-100 text-stone-600 dark:bg-stone-800 border-0 text-xs">
                  Canceled
                </Badge>
              )}
            </div>
          </div>

          {subscription && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              {subscription.cancelAtPeriodEnd ? (
                <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Cancels on {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                </span>
              ) : (
                <span>Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}</span>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            {hasBillingAccount ? (
              <Button
                onClick={handlePortal}
                disabled={portalLoading}
                className="flex items-center gap-2"
                variant="outline"
              >
                <CreditCard className="w-4 h-4" />
                {portalLoading ? 'Loading…' : 'Manage billing'}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            ) : null}

            {plan === 'FREE' && (
              <Link href="/pricing">
                <Button className="bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Upgrade plan
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Credits card */}
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Credits</h2>

          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold font-heading text-foreground tabular-nums">
              {creditBalance}
            </span>
            {plan !== 'FREE' && (
              <span className="text-muted-foreground text-sm">/ {monthlyLimit} this month</span>
            )}
            {plan === 'FREE' && (
              <span className="text-muted-foreground text-sm">credits</span>
            )}
          </div>

          {creditPct !== null && (
            <div className="space-y-1.5">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${creditPct}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">{creditPct}% remaining</p>
            </div>
          )}

          {plan === 'FREE' && (
            <p className="text-sm text-muted-foreground">
              Free tier allows ~6 renders per day.{' '}
              <Link href="/pricing" className="text-amber-600 hover:underline">
                Upgrade
              </Link>{' '}
              for a monthly credit allowance.
            </p>
          )}

          {creditBalance === 0 && plan !== 'FREE' && (
            <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Out of credits.{' '}
                <Link href="/pricing" className="underline">
                  Buy a credit pack
                </Link>{' '}
                to keep rendering.
              </span>
            </div>
          )}
        </div>

        {/* Quick links */}
        <div className="flex gap-3">
          <Link href="/editor">
            <Button variant="outline" size="sm">Go to editor</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline" size="sm">View pricing</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
