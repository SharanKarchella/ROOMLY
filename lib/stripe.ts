import Stripe from 'stripe';
import type { Plan } from '@/app/generated/prisma';

const globalForStripe = globalThis as unknown as { stripe: Stripe };

export const stripe =
  globalForStripe.stripe ??
  new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
    typescript: true,
  });

if (process.env.NODE_ENV !== 'production') globalForStripe.stripe = stripe;

export const PRICE_IDS = {
  STARTER_MONTHLY: process.env.STRIPE_PRICE_STARTER_MONTHLY!,
  STARTER_ANNUAL:  process.env.STRIPE_PRICE_STARTER_ANNUAL!,
  PRO_MONTHLY:     process.env.STRIPE_PRICE_PRO_MONTHLY!,
  PRO_ANNUAL:      process.env.STRIPE_PRICE_PRO_ANNUAL!,
  STUDIO_MONTHLY:  process.env.STRIPE_PRICE_STUDIO_MONTHLY!,
  STUDIO_ANNUAL:   process.env.STRIPE_PRICE_STUDIO_ANNUAL!,
  PACK_100:        process.env.STRIPE_PRICE_PACK_100!,
  PACK_250:        process.env.STRIPE_PRICE_PACK_250!,
  PACK_750:        process.env.STRIPE_PRICE_PACK_750!,
} as const;

// Skip unset env vars so a missing price ID can never become a map key
// (`{ [undefined!]: ... }` would map the literal string "undefined" to a plan).
function buildPriceMap<T>(pairs: Array<[string | undefined, T]>): Record<string, T> {
  const map: Record<string, T> = {};
  for (const [priceId, value] of pairs) {
    if (priceId) map[priceId] = value;
  }
  return map;
}

const PRICE_TO_PLAN = buildPriceMap<Plan>([
  [process.env.STRIPE_PRICE_STARTER_MONTHLY, 'STARTER'],
  [process.env.STRIPE_PRICE_STARTER_ANNUAL, 'STARTER'],
  [process.env.STRIPE_PRICE_PRO_MONTHLY, 'PRO'],
  [process.env.STRIPE_PRICE_PRO_ANNUAL, 'PRO'],
  [process.env.STRIPE_PRICE_STUDIO_MONTHLY, 'STUDIO'],
  [process.env.STRIPE_PRICE_STUDIO_ANNUAL, 'STUDIO'],
]);

export const ANNUAL_PRICE_IDS: ReadonlySet<string> = new Set(
  [
    process.env.STRIPE_PRICE_STARTER_ANNUAL,
    process.env.STRIPE_PRICE_PRO_ANNUAL,
    process.env.STRIPE_PRICE_STUDIO_ANNUAL,
  ].filter((id): id is string => !!id)
);

export function planFromPriceId(priceId: string): Plan | null {
  return PRICE_TO_PLAN[priceId] ?? null;
}

const PACK_CREDITS = buildPriceMap<number>([
  [process.env.STRIPE_PRICE_PACK_100, 100],
  [process.env.STRIPE_PRICE_PACK_250, 250],
  [process.env.STRIPE_PRICE_PACK_750, 750],
]);

export function creditsFromPackPriceId(priceId: string): number | null {
  return PACK_CREDITS[priceId] ?? null;
}
