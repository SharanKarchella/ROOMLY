import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe, planFromPriceId, creditsFromPackPriceId, ANNUAL_PRICE_IDS } from '@/lib/stripe';
import { prisma, isUniqueConstraintError } from '@/lib/db';
import { grantCredits, MONTHLY_CREDITS } from '@/lib/credits';
import type { Plan, PlanStatus } from '@/app/generated/prisma';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const sig = req.headers.get('stripe-signature');

  if (!sig) return NextResponse.json({ error: 'Missing signature' }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event);
        break;
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await upsertSubscriptionFromStripe(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event);
        break;
      case 'invoice.paid':
        await handleInvoicePaid(event);
        break;
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event);
        break;
    }
  } catch (err) {
    console.error(`Stripe webhook error [${event.type}]:`, err);
    return NextResponse.json({ error: 'Handler error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

async function handleCheckoutCompleted(event: Stripe.Event): Promise<void> {
  const session = event.data.object as Stripe.Checkout.Session;
  const userId = session.metadata?.userId;
  if (!userId) return;

  if (session.mode === 'subscription') {
    const customerId = typeof session.customer === 'string'
      ? session.customer
      : (session.customer as Stripe.Customer | null)?.id;

    if (customerId) {
      await prisma.user.updateMany({
        where: { id: userId, stripeCustomerId: null },
        data: { stripeCustomerId: customerId },
      });
    }
  }

  if (session.mode === 'payment') {
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
    const priceId = lineItems.data[0]?.price?.id;
    if (!priceId) return;

    const credits = creditsFromPackPriceId(priceId);
    if (!credits) return;

    try {
      await grantCredits(userId, credits, 'credit_pack', event.id);
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
    }
  }
}

/**
 * Sync a Stripe subscription into our DB (subscription row + user plan).
 * Used by customer.subscription.created/updated and as a fallback when
 * invoice.paid arrives before those events.
 */
async function upsertSubscriptionFromStripe(sub: Stripe.Subscription): Promise<void> {
  const userId = sub.metadata?.userId;
  if (!userId) return;

  const priceId = sub.items.data[0]?.price.id;
  if (!priceId) return;

  const plan: Plan = planFromPriceId(priceId) ?? 'FREE';
  const planStatus: PlanStatus = stripeStatusToPlanStatus(sub.status);
  const currentPeriodEnd = new Date((sub.items.data[0]?.current_period_end ?? 0) * 1000);

  await prisma.$transaction([
    prisma.subscription.upsert({
      where: { stripeSubscriptionId: sub.id },
      create: {
        userId,
        stripeSubscriptionId: sub.id,
        priceId,
        plan,
        status: sub.status,
        currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      },
      update: {
        priceId,
        plan,
        status: sub.status,
        currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { plan, planStatus },
    }),
  ]);
}

async function handleSubscriptionDeleted(event: Stripe.Event): Promise<void> {
  const sub = event.data.object as Stripe.Subscription;
  const userId = sub.metadata?.userId;
  if (!userId) return;

  await prisma.$transaction([
    prisma.subscription.updateMany({
      where: { stripeSubscriptionId: sub.id },
      data: { status: 'canceled' },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { plan: 'FREE', planStatus: 'CANCELED' },
    }),
  ]);
}

/**
 * Grant plan credits on every paid invoice — including the first one at
 * subscription creation. Annual invoices grant 12 months of credits upfront
 * since Stripe only invoices them once a year. Idempotent on event.id.
 */
async function handleInvoicePaid(event: Stripe.Event): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;

  const subscriptionId = getSubscriptionId(invoice);
  if (!subscriptionId) return;

  let subscription = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
  });

  // Stripe doesn't guarantee event order: invoice.paid can land before
  // customer.subscription.created. Pull the subscription and sync it.
  if (!subscription) {
    const stripeSub = await stripe.subscriptions.retrieve(subscriptionId);
    await upsertSubscriptionFromStripe(stripeSub);
    subscription = await prisma.subscription.findUnique({
      where: { stripeSubscriptionId: subscriptionId },
    });
  }
  if (!subscription) return;

  const monthlyCredits = MONTHLY_CREDITS[subscription.plan];
  if (!monthlyCredits) return;

  const isAnnual = ANNUAL_PRICE_IDS.has(subscription.priceId);
  const credits = monthlyCredits * (isAnnual ? 12 : 1);
  const reason =
    invoice.billing_reason === 'subscription_create' ? 'subscription_start' : 'subscription_renewal';

  try {
    await grantCredits(subscription.userId, credits, reason, event.id);
  } catch (err) {
    if (!isUniqueConstraintError(err)) throw err;
  }
}

async function handleInvoicePaymentFailed(event: Stripe.Event): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;
  const subscriptionId = getSubscriptionId(invoice);
  if (!subscriptionId) return;

  const subscription = await prisma.subscription.findUnique({
    where: { stripeSubscriptionId: subscriptionId },
  });
  if (!subscription) return;

  await prisma.user.update({
    where: { id: subscription.userId },
    data: { planStatus: 'PAST_DUE' },
  });
}

function getSubscriptionId(invoice: Stripe.Invoice): string | null {
  const subDetails = invoice.parent?.subscription_details;
  if (!subDetails) return null;
  const sub = subDetails.subscription;
  if (!sub) return null;
  return typeof sub === 'string' ? sub : sub.id;
}

function stripeStatusToPlanStatus(status: Stripe.Subscription.Status): PlanStatus {
  switch (status) {
    case 'active':   return 'ACTIVE';
    case 'trialing': return 'TRIALING';
    case 'past_due': return 'PAST_DUE';
    default:         return 'CANCELED';
  }
}
