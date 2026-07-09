# Roomly — Claude Code Project Guide

## Project overview
Roomly is an AI room redesign SaaS. Users upload a room photo, pick a style, and get AI-redesigned versions in ~10 seconds. Free watermarked tier converts to paid subscriptions and credit packs. Target: $15k MRR.

Reference: interiorai.com. Original UI. AWS-hosted. Stripe billing. Managed AI inference.

## Build order (do not skip ahead)
1. **Attract** — landing + editor UI + working render (no paywall)
2. **Stripe** — subscriptions + credit packs + ledger + paywall/watermark
3. **AWS** — deploy app, DB, storage, domain, email
4. **Integrate** — wire auth + billing + render pipeline end-to-end
5. **Full product** — virtual staging, history/gallery, account/billing, polish
6. **Test** — E2E + Stripe test mode + load/abuse
7. **Advertise** — launch + ads + content

## Tech stack
- **Framework:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- **DB:** PostgreSQL (AWS RDS / Aurora Serverless v2) via Prisma or Drizzle
- **Auth:** Clerk (preferred) or Auth.js / Cognito
- **Storage:** S3 + CloudFront (direct browser upload via presigned URLs)
- **Async jobs:** SQS + Lambda worker for render webhooks
- **AI inference:** Replicate or fal.ai — always behind a `RenderProvider` interface
- **Payments:** Stripe Checkout + Billing + Customer Portal + Stripe Tax
- **Email:** AWS SES or Resend
- **Analytics:** PostHog
- **Image processing:** sharp (watermark, thumbnails)

## Key architectural decisions
- AI providers must be swappable — always use the `RenderProvider` abstraction.
- Render pipeline is async: create job → SQS → call provider with webhook → worker watermarks/stores/decrements → frontend polls or SSE.
- Credits are idempotent on `stripe_event_id` — never double-credit.
- Free tier: watermarked, low-res, ~6/day cap, slow queue, verified email required.
- First render allowed without signup; gate HD/no-watermark download behind signup.

## Data model summary
- `users` — plan, credit_balance, stripe_customer_id
- `renders` — input/output URLs, status (queued→processing→done→failed), credits_used, is_watermarked
- `credit_transactions` — delta, reason, stripe_event_id (idempotency key)
- `subscriptions` — stripe_subscription_id, plan, status, current_period_end
- `styles` — prompt_template, negative_prompt, preview_image (seed data)

## API routes
```
POST   /api/uploads/presign
POST   /api/renders
GET    /api/renders/:id          (poll)
GET    /api/renders/:id/stream   (SSE)
GET    /api/renders              (history)
POST   /api/webhooks/replicate   (or /fal)
POST   /api/checkout
POST   /api/portal
POST   /api/webhooks/stripe
GET    /api/me
```

## UI screens
1. Landing — hero before/after slider, style grid, pricing, social proof, public gallery
2. Editor — canvas + before/after slider, variation thumbnails, right-side controls (room type, style cards, strength slider, generate button)
3. Gallery — render history; download, favorite, re-run, delete
4. Pricing — 3 tiers + credit packs; monthly/annual toggle
5. Account/Billing — credit balance, usage, Stripe Customer Portal link
6. Auth — magic link or Clerk minimal UI

## Pricing
| Tier | Monthly | Annual | Renders/mo |
|---|---|---|---|
| Free | $0 | — | ~6/day, slow, watermarked |
| Starter | $19 | $15/mo | 150 |
| Pro | $49 | $39/mo | 600 |
| Studio | $99 | $79/mo | 2,000 |
| Credit packs | $9/100 · $19/250 · $49/750 | one-time | — |

## Required env vars
```
DATABASE_URL=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET=
CLOUDFRONT_DOMAIN=
SQS_QUEUE_URL=
REPLICATE_API_TOKEN=    # or FAL_KEY=
RENDER_WEBHOOK_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_PRICE_STARTER_MONTHLY=
STRIPE_PRICE_STARTER_ANNUAL=
STRIPE_PRICE_PRO_MONTHLY=
STRIPE_PRICE_PRO_ANNUAL=
STRIPE_PRICE_STUDIO_MONTHLY=
STRIPE_PRICE_STUDIO_ANNUAL=
STRIPE_PRICE_PACK_100=
STRIPE_PRICE_PACK_250=
STRIPE_PRICE_PACK_750=
SES_FROM_EMAIL=
POSTHOG_KEY=
APP_URL=
```

## Out of scope (v1)
Team seats, public API, native mobile apps, 3D/AR, furniture shopping links, exterior/garden mode.

## Reference docs in this folder
- `PRD.md` — full product requirements
- `BUILD_SPEC.md` — detailed build brief with full data model, API routes, AWS setup
- `PLAN.md` — business strategy and milestone plan
