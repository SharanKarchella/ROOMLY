import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/db';
import { stripe, PRICE_IDS } from '@/lib/stripe';

const ALL_PRICE_IDS = new Set(Object.values(PRICE_IDS));

const SUBSCRIPTION_PRICES = new Set([
  PRICE_IDS.STARTER_MONTHLY, PRICE_IDS.STARTER_ANNUAL,
  PRICE_IDS.PRO_MONTHLY,     PRICE_IDS.PRO_ANNUAL,
  PRICE_IDS.STUDIO_MONTHLY,  PRICE_IDS.STUDIO_ANNUAL,
]);

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const { priceId } = body ?? {};

  if (!priceId || !ALL_PRICE_IDS.has(priceId)) {
    return NextResponse.json({ error: 'Invalid priceId' }, { status: 400 });
  }

  const dbUser = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!dbUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  let customerId = dbUser.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: dbUser.email,
      name: dbUser.name ?? undefined,
      metadata: { userId: dbUser.id, clerkId: userId },
    });
    customerId = customer.id;
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { stripeCustomerId: customerId },
    });
  }

  const appUrl = process.env.APP_URL!;
  const isSubscription = SUBSCRIPTION_PRICES.has(priceId);

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    mode: isSubscription ? 'subscription' : 'payment',
    success_url: `${appUrl}/account?checkout=success`,
    cancel_url: `${appUrl}/pricing?checkout=canceled`,
    metadata: { userId: dbUser.id },
    ...(isSubscription && {
      allow_promotion_codes: true,
      subscription_data: { metadata: { userId: dbUser.id } },
    }),
  });

  return NextResponse.json({ url: session.url });
}
