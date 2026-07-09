# BUILD SPEC — Roomly (AI Room Redesign SaaS)

> Paste this whole file into your IDE/AI coding agent as the project brief. Replace `Roomly` with the final brand name once chosen. Goal: ship an InteriorAI-style app with an original, simple UI → reach $15k+ MRR. Build in the phase order below.

## 0. One-liner
A web app where anyone uploads a room photo, picks a style, and gets AI-redesigned versions in ~10 seconds. Free watermarked tier → paid subscriptions + credit packs. Managed AI inference, AWS hosting, Stripe billing.

## 1. Build order (do not reorder)
1. **Attract** — landing page + editor UI + working render (no paywall yet).
2. **Stripe** — subscriptions + credit packs + credits ledger + paywall/watermark.
3. **AWS** — deploy app, DB, storage, domain, email.
4. **Integrate everything** — wire auth + billing + render pipeline end-to-end.
5. **Build full product** — virtual staging mode, history/gallery, account/billing pages, polish.
6. **Test** — E2E flows + Stripe test mode + load/abuse test.
7. **Advertise** — launch, ads, content (after testing).

## 2. Tech stack (exact)
- **Frontend/Backend:** Next.js (App Router) + TypeScript + Tailwind + shadcn/ui.
- **DB:** PostgreSQL (AWS RDS or Aurora Serverless v2). ORM: Prisma or Drizzle.
- **Auth:** Clerk (fastest) or Auth.js; AWS Cognito if going fully AWS-native.
- **Storage/CDN:** S3 + CloudFront. Direct browser upload via presigned URLs.
- **Async jobs:** SQS + worker (Lambda) for render webhooks.
- **AI inference:** managed API — Replicate or fal.ai. Behind a `RenderProvider` interface.
- **Payments:** Stripe (Checkout + Billing + Customer Portal + Stripe Tax).
- **Email:** AWS SES (or Resend).
- **Analytics:** PostHog.
- **Image utils:** sharp (watermark, thumbnails, upscale step).

## 3. UI / UX (new, original, simple)
**Principle:** a first-time user gets a result in under 30 seconds, no instructions. Defaults everywhere. Mobile-first. Aesthetic = clean, warm-neutral, one accent color, generous whitespace, rounded cards, smooth fade-ins. The UI is the marketing.

**Screens:**
1. **Landing** — hero with live before/after slider demo, one CTA ("Redesign my room"), style examples grid, pricing, social proof, public gallery. SEO-friendly (SSR).
2. **Editor (core screen)** — single screen, two zones:
   - Left/center: large **canvas** with a draggable **before/after reveal slider**; thumbnail strip of variations + upload below.
   - Right: simple controls — **Room type** select, **Style** as visual cards (one selected), **Change strength** slider, **Generate** button, credits + ETA. (See mockup.)
   - Instant first render allowed without signup; gate HD download/no-watermark behind signup.
3. **Results / Gallery** — grid of past renders; download, favorite, re-run, delete.
4. **Pricing** — 3 tiers + credit packs; monthly/annual toggle.
5. **Account / Billing** — credit balance, usage, "Manage billing" → Stripe Customer Portal.
6. **Auth** — minimal signup/login (magic link or Clerk).

**States to design:** empty (no render yet), loading (skeleton shimmer on canvas), success (fade-in + before/after), error (friendly retry), out-of-credits (upgrade nudge).

## 4. Core user flow
Upload photo (drag-drop / mobile camera) → app suggests room type → pick a style card → (optional prompt + strength) → Generate → 1–4 variations appear → drag before/after → download or save. Free output is watermarked + low-res; paid is HD + no watermark + private.

## 5. AI render pipeline
- **Restyle (MVP):** Flux.1 Kontext (image-edit, preserves room geometry) via Replicate/fal.
- **Virtual staging (Phase 5):** segmentation + inpainting to add furniture to empty rooms.
- Curated **prompt templates per (style × room type)** + negative prompts — users never have to prompt well.
- Map the UI "strength" slider to model params.
- **Async + webhooks:** create job → enqueue → call provider with webhook URL → provider calls back → worker watermarks (if free), stores in S3, marks job done, decrements credits. Frontend polls or uses SSE.
- Cost target ~$0.03/render. Wrap in `RenderProvider` so providers are swappable / self-hostable later.

## 6. Data model (tables)
- `users`: id, email, name, stripe_customer_id, plan, plan_status, credit_balance, role, created_at.
- `renders`: id, user_id, input_image_url, output_image_urls[], room_type, style, prompt, strength, num_variations, status (queued|processing|done|failed), provider, provider_job_id, credits_used, is_watermarked, created_at.
- `credit_transactions`: id, user_id, delta, reason (signup_bonus|monthly_grant|pack_purchase|render_spend|refund), stripe_event_id, created_at.
- `subscriptions`: id, user_id, stripe_subscription_id, price_id, plan, status, current_period_end.
- `styles`: id, name, slug, category, prompt_template, negative_prompt, preview_image (config/seed data).
- `favorites` (optional): id, user_id, render_id.

## 7. API routes (Next.js)
- `POST /api/uploads/presign` → S3 presigned upload URL.
- `POST /api/renders` → check credits/quota, create job, enqueue, call provider; returns jobId.
- `GET /api/renders/:id` (poll) or `GET /api/renders/:id/stream` (SSE) → status/result.
- `GET /api/renders` → user history.
- `POST /api/webhooks/replicate` (or fal) → handle render completion.
- `POST /api/checkout` → Stripe Checkout session (subscription or credit pack).
- `POST /api/portal` → Stripe Customer Portal session.
- `POST /api/webhooks/stripe` → billing sync.
- `GET /api/me` → user, plan, credit balance.

## 8. Stripe
**Products / prices:**
- Recurring: Starter, Pro, Studio — each with monthly + annual price IDs.
- One-time: credit packs (100 / 250 / 750).

**Pricing:**
| Tier | Monthly | Annual | Renders/mo | Perks |
|---|---|---|---|---|
| Free | $0 | — | ~6/day, slow queue | watermark, low-res, private off, restyle only |
| Starter | $19 | $15/mo | 150 | no watermark, HD, private, all styles |
| Pro | $49 | $39/mo | 600 | + virtual staging, commercial license, priority, bulk |
| Studio | $99 | $79/mo | 2,000 | + 4K, seats (later), top priority |
| Credit packs | $9 / 100 · $19 / 250 · $49 / 750 | one-time | — | expire 12 mo |

**Flows:** Stripe Checkout for purchases; Customer Portal for upgrade/downgrade/cancel/payment method; Stripe Tax on.

**Webhooks → sync DB:**
- `checkout.session.completed` → activate sub OR add credits.
- `customer.subscription.created/updated/deleted` → set plan + status.
- `invoice.paid` → grant/reset monthly credit allotment.
- `invoice.payment_failed` → dunning + restrict access.

**Credits:** balance per user; monthly refill on `invoice.paid`; packs add on purchase; each render decrements (idempotent on stripe_event_id).

## 9. AWS deployment
- **Route 53** (DNS) + **ACM** (TLS) + **CloudFront** (CDN).
- **App hosting:** App Runner (simplest container) or Amplify Hosting (easiest Next SSR) or ECS Fargate.
- **DB:** RDS Postgres / Aurora Serverless v2.
- **S3** (uploads + outputs; lifecycle-expire free-tier outputs).
- **SQS** (render queue) + **Lambda** (webhook handler + worker).
- **SES** (email), **Secrets Manager** (keys), **CloudWatch** (logs/alarms), **WAF + rate limiting** (free-tier abuse/cost protection).
- Fixed cost ~$100–300/mo + variable inference. (Speed alt: Vercel + Supabase first, migrate to AWS later.)

## 10. Env vars
```
DATABASE_URL=
NEXTAUTH_SECRET= (or CLERK_SECRET_KEY / NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
AWS_REGION=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET=
CLOUDFRONT_DOMAIN=
SQS_QUEUE_URL=
REPLICATE_API_TOKEN=   (or FAL_KEY=)
RENDER_WEBHOOK_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_PRICE_STARTER_MONTHLY= (+ annual, pro, studio, credit packs...)
SES_FROM_EMAIL=
POSTHOG_KEY=
APP_URL=
```

## 11. Free-tier guardrails (cost control)
First render without signup → gate download/HD behind signup. Free outputs: watermarked + low-res + shared slow queue + ~6/day cap + verified email required. WAF + per-IP/per-user rate limits. Treat free inference as CAC.

## 12. Acceptance criteria
- **Phase 1:** upload → pick style → see redesigned image; before/after slider works; provider webhook updates job; no crashes on mobile.
- **Phase 2:** signup/login; Stripe test-mode purchase grants credits; render decrements credits; free outputs watermarked; out-of-credits blocks + nudges upgrade; webhooks idempotent.
- **Phase 3:** deployed on AWS at custom domain over HTTPS; images served via CloudFront; transactional emails send.
- **Phase 4:** virtual staging mode works; history/gallery + account/billing pages live; Customer Portal manages subscription.
- **Phase 5/6:** E2E tests pass; Stripe test cards (success/decline) handled; basic load/abuse test passes; analytics tracking signup→activation→paid funnel.

## 13. Out of scope (v1)
Team seats, public API, native mobile apps, 3D/AR, real furniture shopping links, exterior/garden mode. Post-PMF only.

## 14. MRR target math
$15k MRR ≈ ~430 paying customers at ~$35 blended ARPU (balanced), or ~310 at $49 (real-estate-led), plus credit revenue. At ~3% free→paid that's ~14,000 free signups → drive via SEO + watermark virality + ads (lead with real-estate virtual staging — best ROI).
