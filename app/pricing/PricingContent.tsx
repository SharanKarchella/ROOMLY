'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, SignInButton } from '@clerk/nextjs';
import Link from 'next/link';
import { toast } from 'sonner';
import { Check, Sparkles, Zap } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BackgroundGradient } from '@/components/aceternity/background-gradient';

interface PriceIds {
  starterMonthly: string;
  starterAnnual: string;
  proMonthly: string;
  proAnnual: string;
  studioMonthly: string;
  studioAnnual: string;
  pack100: string;
  pack250: string;
  pack750: string;
}

interface PricingContentProps {
  priceIds: PriceIds;
}

type Billing = 'monthly' | 'annual';

export function PricingContent({ priceIds }: PricingContentProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const [billing, setBilling] = useState<Billing>('monthly');
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);

  async function handleCheckout(priceId: string) {
    if (!isSignedIn) return;
    setLoadingPriceId(priceId);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Checkout failed');
      router.push(data.url);
    } catch {
      toast.error('Failed to start checkout. Please try again.');
      setLoadingPriceId(null);
    }
  }

  const plans = [
    {
      tier: 'Free',
      monthlyPrice: 0,
      annualPrice: 0,
      credits: '~6 renders / day',
      features: ['All 8 design styles', 'Watermarked output', 'Standard quality'],
      priceId: { monthly: null, annual: null },
      cta: 'Start free',
      href: '/editor',
    },
    {
      tier: 'Starter',
      monthlyPrice: 19,
      annualPrice: 15,
      credits: '150 renders / month',
      features: ['No watermark', 'HD quality downloads', 'Private renders', 'Priority queue'],
      priceId: { monthly: priceIds.starterMonthly, annual: priceIds.starterAnnual },
      highlighted: true,
      cta: 'Get started',
    },
    {
      tier: 'Pro',
      monthlyPrice: 49,
      annualPrice: 39,
      credits: '600 renders / month',
      features: ['Everything in Starter', 'Virtual staging', 'Commercial license', '4-variation batches'],
      priceId: { monthly: priceIds.proMonthly, annual: priceIds.proAnnual },
      cta: 'Get started',
    },
    {
      tier: 'Studio',
      monthlyPrice: 99,
      annualPrice: 79,
      credits: '2,000 renders / month',
      features: ['Everything in Pro', 'Top priority queue', 'Team seats (coming soon)'],
      priceId: { monthly: priceIds.studioMonthly, annual: priceIds.studioAnnual },
      cta: 'Get started',
    },
  ] as const;

  const packs = [
    { label: '100 renders', price: '$9', priceId: priceIds.pack100 },
    { label: '250 renders', price: '$19', priceId: priceIds.pack250 },
    { label: '750 renders', price: '$49', priceId: priceIds.pack750 },
  ] as const;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 py-20 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 space-y-4">
            <h1 className="text-4xl sm:text-5xl font-bold font-heading text-foreground">
              Simple, transparent pricing
            </h1>
            <p className="text-muted-foreground text-lg">Start free. Upgrade when you need more.</p>

            {/* Billing toggle */}
            <div className="inline-flex items-center gap-1 bg-muted rounded-xl p-1 mt-4">
              <button
                onClick={() => setBilling('monthly')}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  billing === 'monthly'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBilling('annual')}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  billing === 'annual'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Annual
                <Badge className="bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300 text-[10px] px-1.5 py-0 border-0">
                  Save 21%
                </Badge>
              </button>
            </div>
          </div>

          {/* Plan cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
            {plans.map((plan) => {
              const priceId = plan.priceId[billing];
              const displayPrice = billing === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
              const isLoading = loadingPriceId === priceId;

              const highlighted = 'highlighted' in plan && plan.highlighted;

              const inner = (
                <div
                  className={`relative rounded-2xl p-6 flex flex-col gap-4 h-full ${
                    highlighted ? 'bg-card' : 'bg-card border border-border'
                  }`}
                >
                  {highlighted && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-amber-500 text-white text-xs px-3 shadow">Most popular</Badge>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                      {plan.tier}
                    </p>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-4xl font-bold font-heading text-foreground">
                        {displayPrice === 0 ? 'Free' : `$${displayPrice}`}
                      </span>
                      {displayPrice > 0 && (
                        <span className="text-muted-foreground text-sm">/mo</span>
                      )}
                    </div>
                    {billing === 'annual' && displayPrice > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">billed annually</p>
                    )}
                  </div>

                  <p className="text-sm text-foreground font-medium">{plan.credits}</p>

                  <ul className="space-y-2 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  {priceId === null ? (
                    <Link href={(plan as { href?: string }).href ?? '/editor'}>
                      <Button variant="outline" className="w-full">{plan.cta}</Button>
                    </Link>
                  ) : isSignedIn ? (
                    <Button
                      onClick={() => handleCheckout(priceId)}
                      disabled={isLoading}
                      className={`w-full ${
                        highlighted
                          ? 'bg-amber-500 hover:bg-amber-600 text-white'
                          : 'bg-foreground text-background hover:opacity-90'
                      }`}
                    >
                      {isLoading ? 'Loading…' : plan.cta}
                    </Button>
                  ) : (
                    <SignInButton mode="modal">
                      <Button
                        className={`w-full ${
                          highlighted
                            ? 'bg-amber-500 hover:bg-amber-600 text-white'
                            : 'bg-foreground text-background hover:opacity-90'
                        }`}
                      >
                        {plan.cta}
                      </Button>
                    </SignInButton>
                  )}
                </div>
              );

              return highlighted ? (
                <BackgroundGradient
                  key={plan.tier}
                  containerClassName="rounded-2xl h-full"
                  className="rounded-2xl h-full"
                >
                  {inner}
                </BackgroundGradient>
              ) : (
                <div key={plan.tier}>{inner}</div>
              );
            })}
          </div>

          {/* Credit packs */}
          <div className="mt-16">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold font-heading text-foreground flex items-center justify-center gap-2">
                <Zap className="w-5 h-5 text-amber-500" />
                Credit packs
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                One-time purchase · Never expire · Use anytime
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
              {packs.map((pack) => {
                const isLoading = loadingPriceId === pack.priceId;
                return (
                  <div
                    key={pack.label}
                    className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4 text-center"
                  >
                    <div>
                      <p className="text-3xl font-bold font-heading text-foreground">{pack.price}</p>
                      <p className="text-sm text-muted-foreground mt-1">{pack.label}</p>
                    </div>
                    {isSignedIn ? (
                      <Button
                        variant="outline"
                        onClick={() => handleCheckout(pack.priceId)}
                        disabled={isLoading}
                      >
                        {isLoading ? 'Loading…' : 'Buy now'}
                      </Button>
                    ) : (
                      <SignInButton mode="modal">
                        <Button variant="outline" className="w-full">Buy now</Button>
                      </SignInButton>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer note */}
          <p className="text-center text-xs text-muted-foreground mt-12 flex items-center justify-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            All plans include access to all 8 AI design styles. Billed in USD. Cancel anytime.
          </p>
        </div>
      </main>
    </div>
  );
}
