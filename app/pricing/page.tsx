import type { Metadata } from 'next';
import { PRICE_IDS } from '@/lib/stripe';
import { PricingContent } from './PricingContent';

export const metadata: Metadata = {
  title: 'Pricing — Roomly',
  description: 'Simple, transparent pricing. Start free. Upgrade when you need more renders.',
};

export default function PricingPage() {
  return (
    <PricingContent
      priceIds={{
        starterMonthly: PRICE_IDS.STARTER_MONTHLY,
        starterAnnual:  PRICE_IDS.STARTER_ANNUAL,
        proMonthly:     PRICE_IDS.PRO_MONTHLY,
        proAnnual:      PRICE_IDS.PRO_ANNUAL,
        studioMonthly:  PRICE_IDS.STUDIO_MONTHLY,
        studioAnnual:   PRICE_IDS.STUDIO_ANNUAL,
        pack100:        PRICE_IDS.PACK_100,
        pack250:        PRICE_IDS.PACK_250,
        pack750:        PRICE_IDS.PACK_750,
      }}
    />
  );
}
