# Roomly — Build Prompt

You are building **Roomly**, an AI room redesign SaaS. Your goal is to ship a production-ready app that lets anyone upload a room photo, pick a style, and get AI-redesigned versions in ~10 seconds. The business model is a free watermarked tier converting to paid subscriptions and credit packs. Target: **$15k MRR**.

Reference: interiorai.com. Build an original, simpler UI. Do not copy their design.

---

## Stack (exact — do not substitute without asking)
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- PostgreSQL via Prisma (or Drizzle) on AWS RDS / Aurora Serverless v2
- Clerk for auth (magic link + Google)
- AWS S3 + CloudFront for storage/CDN
- AWS SQS + Lambda for async render jobs
- Replicate or fal.ai for AI inference — behind a `RenderProvider` interface
- Stripe for payments (Checkout + Billing + Customer Portal + Stripe Tax)
- AWS SES (or Resend) for email
- PostHog for analytics
- sharp for watermarking and thumbnails

---

## Build in this exact order

### Phase 1 — Attract (ship this first)
- Landing page: hero with live before/after slider demo, one CTA ("Redesign my room"), style examples grid, social proof snippet, pricing preview. SSR for SEO.
- Editor screen: large canvas with before/after reveal slider, variation thumbnails below, right-side controls panel (room type select, style visual cards, change-strength slider, generate button, credits remaining, ETA).
- Working render: upload photo via S3 presigned URL → call Replicate/fal Flux.1 Kontext → display result. No paywall yet.
- First render allowed without signup. Gate HD download + no-watermark behind signup.
- Acceptance: upload → pick style → see redesigned image; before/after slider works; no crashes on mobile.

### Phase 2 — Stripe
- Auth: Clerk signup/login.
- Credit ledger: `credit_transactions` table; monthly allotment per plan; pack purchase adds credits; each render decrements; idempotent on `stripe_event_id`.
- Stripe Checkout for subscriptions (Starter/Pro/Studio monthly+annual) and credit packs. Customer Portal for manage/cancel. Stripe Tax on.
- Webhook handlers: `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed`.
- Free outputs: watermarked + low-res + ~6/day cap + verified email required.
- Acceptance: purchase grants credits; render decrements; free outputs watermarked; out-of-credits blocks and shows upgrade nudge; webhooks idempotent.

### Phase 3 — AWS deployment
- Route 53 + ACM + CloudFront + App Runner (or Amplify Hosting).
- RDS Postgres / Aurora Serverless v2.
- S3 (lifecycle-expire free-tier outputs), SQS, Lambda worker.
- SES transactional email.
- WAF + rate limits for free-tier abuse protection.
- Acceptance: app live at custom domain over HTTPS; images served via CloudFront; emails send.

### Phase 4 — Integration
- Wire auth + billing + render pipeline end-to-end.
- Async render flow: create job → SQS → call provider with webhook → Lambda worker watermarks (free), stores in S3, marks done, decrements credits → frontend polls or SSE.
- Acceptance: full flow works in production; Stripe test-mode purchase → render → watermark/HD based on plan.

### Phase 5 — Full product
- Virtual staging mode: segmentation + inpainting on empty rooms; "Digitally staged" disclosure label mandatory.
- History/gallery page: grid of past renders; download, favorite, re-run, delete.
- Account/Billing page: credit balance, usage history, "Manage billing" → Stripe Customer Portal.
- Public gallery page for SEO + virality.

### Phase 6 — Test
- E2E tests for core flows (upload → generate → download; signup → purchase → credits granted).
- Stripe test cards (success, decline, 3DS).
- Basic load/abuse test; verify WAF rate limits.

### Phase 7 — Advertise
- Launch. Paid ads leading with real-estate virtual staging (best ROI). SEO content. Watermark virality.

---

## UI / UX principles
- Mobile-first. Warm neutral palette. One accent color. Generous whitespace. Rounded cards. Smooth fade-ins.
- A first-time user gets a result in under 30 seconds with zero instructions. Defaults everywhere.
- Every screen must handle: empty state, loading shimmer, success (fade-in), error (friendly retry), out-of-credits (upgrade nudge).

---

## AI render pipeline details
- Model: Flux.1 Kontext (preserves room geometry) via Replicate or fal.ai.
- Use curated prompt templates per `(style × room_type)` with negative prompts — users never need to write prompts.
- UI strength slider maps to model conditioning params.
- Cost target: ~$0.03/render. Wrap all provider calls in a `RenderProvider` interface so providers are swappable.

---

## Data model
```sql
users (id, email, name, stripe_customer_id, plan, plan_status, credit_balance, role, created_at)
renders (id, user_id, input_image_url, output_image_urls[], room_type, style, prompt, strength, num_variations, status, provider, provider_job_id, credits_used, is_watermarked, created_at)
credit_transactions (id, user_id, delta, reason, stripe_event_id, created_at)
subscriptions (id, user_id, stripe_subscription_id, price_id, plan, status, current_period_end)
styles (id, name, slug, category, prompt_template, negative_prompt, preview_image)
favorites (id, user_id, render_id)
```

---

## Pricing
| Tier | Monthly | Annual | Renders/mo | Perks |
|---|---|---|---|---|
| Free | $0 | — | ~6/day, slow | watermark, low-res, restyle only |
| Starter | $19 | $15/mo | 150 | no watermark, HD, private, all styles |
| Pro | $49 | $39/mo | 600 | + virtual staging, commercial license, priority |
| Studio | $99 | $79/mo | 2,000 | + 4K, top priority |
| Pack 100 | $9 | one-time | 100 | expire 12 mo |
| Pack 250 | $19 | one-time | 250 | expire 12 mo |
| Pack 750 | $49 | one-time | 750 | expire 12 mo |

---

## Out of scope for v1
Team seats, public API, native mobile apps, 3D/AR, real furniture shopping links, exterior/garden mode.

---

## Success criteria
- North star: $15k MRR (~430 payers at ~$35 blended ARPU).
- Funnel: visit → first render (activation) → signup → paid. Track each step in PostHog.
- Free→paid conversion target ~3%. Gross margin ≥ 75% on paid. Free-tier inference cost per signup ≤ ~$0.30.
