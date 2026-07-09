# PRD — Roomly (AI Room Redesign SaaS)

> Product Requirements Document for the interior-design app (InteriorAI-style, original UI).
> Companion docs in this folder: `PLAN.md` (business/strategy) and `BUILD_SPEC.md` (build brief to paste into an IDE).
> Rename `Roomly` once the final brand is chosen.

---

## 1. Overview & problem
People want to see what a room could look like in a different style before spending money on furniture, renovation, or staging — but hiring a designer or physically staging is slow and expensive. **Roomly** lets anyone upload a room photo, pick a style, and get AI-redesigned versions in ~10 seconds, while keeping the room's real structure (walls, windows, layout).

**Reference:** interiorai.com (reportedly ~$35k MRR). We copy the proven mechanic, ship an original/simpler UI, and target **≥ $15k MRR**.

## 2. Goals & non-goals
**Goals (v1)**
- A first-time visitor gets a usable redesigned image in under 30 seconds, with no instructions.
- Free watermarked tier that converts into paid subscriptions + credit packs.
- Profitable unit economics on managed inference (~$0.03/render, ~75–85% gross margin on paid).
- Deployed on AWS with Stripe billing and a custom domain.

**Non-goals (v1)**
- Team seats, public API, native mobile apps, 3D/AR, real furniture shopping links, exterior/garden mode. (Post-PMF.)

## 3. Target users (serve all; lead ads with real estate)
| Persona | Need | Willingness to pay | Role |
|---|---|---|---|
| Real-estate agent | Stage listings cheaply/fast vs physical staging | High ($49–99/mo) | Primary ad wedge (best ROI) |
| Homeowner / renter | "What could my room look like?" | Low–mid ($12–19/mo) | Volume + SEO + viral free tier |
| Interior designer | Fast client concepting | Mid ($29–49/mo) | Sticky, word-of-mouth |

## 4. Key user stories
- As a visitor, I can upload a room photo and get a redesigned version without creating an account.
- As a user, I can pick a room type and a style from visual cards and generate 1–4 variations.
- As a user, I can drag a before/after slider and download my result (HD + no watermark once paid).
- As a real-estate agent, I can turn an empty room into a furnished one (virtual staging) and label it as digitally staged.
- As a user, I can see my render history, re-run, favorite, and delete.
- As a paying user, I can manage my subscription and see my credit balance.
- As the business, free outputs are watermarked + capped so inference cost stays bounded.

## 5. Functional requirements
**Core render (P1)**
- Photo upload (drag-drop + mobile camera) via S3 presigned URL.
- Room-type selector + style cards + optional prompt + "change strength" slider + variation count (1–4).
- Restyle generation that preserves room geometry (Flux.1 Kontext via Replicate/fal), async with webhook callback.
- Before/after reveal slider; variation thumbnails; download.

**Accounts & billing (P2)**
- Auth (Clerk or Cognito; magic link / Google).
- Credit ledger: monthly allotment per plan + one-time credit packs; each render decrements; idempotent on Stripe event id.
- Stripe Checkout (subscriptions + packs), Customer Portal, Stripe Tax, webhooks syncing plan/status/credits.
- Free outputs watermarked + low-res + ~6/day cap + verified email + WAF/rate limits.

**Full product (P5)**
- Virtual staging mode (segmentation + inpainting on empty rooms) with "digitally staged" disclosure/label.
- History/gallery, account/billing pages, public gallery (SEO + virality).

## 6. UX requirements (new, simple UI)
- Mobile-first; warm-neutral palette; one accent color; generous whitespace; rounded cards; smooth fade-ins.
- Screens: Landing (hero with live before/after) · Editor (canvas + simple right-side controls) · Gallery · Pricing · Account/Billing · Auth.
- Required states: empty, loading shimmer, success fade-in, error retry, out-of-credits upsell.
- First render free without signup; gate HD/no-watermark download behind signup.

## 7. AI / technical requirements
- Managed inference behind a `RenderProvider` interface (swappable / self-hostable later).
- Curated prompt templates per (style × room type) + negative prompts; UI strength slider maps to model params.
- Async pipeline: create job → SQS → call provider with webhook → worker watermarks (free), stores in S3, marks done, decrements credits → frontend polls/SSE.
- Stack: Next.js + TS + Tailwind + shadcn/ui · PostgreSQL (RDS/Aurora) + Prisma/Drizzle · S3 + CloudFront · SQS + Lambda · SES · PostHog · sharp.
- AWS: Route 53 + ACM + CloudFront + App Runner/Amplify/Fargate + RDS + SQS + Lambda + SES + Secrets Manager + CloudWatch + WAF. (See `BUILD_SPEC.md` for data model, API routes, env vars.)

## 8. Monetization
| Tier | Monthly | Annual | Renders/mo | Perks |
|---|---|---|---|---|
| Free | $0 | — | ~6/day, slow | watermark, low-res, restyle only |
| Starter | $19 | $15/mo | 150 | no watermark, HD, private, all styles |
| Pro | $49 | $39/mo | 600 | + virtual staging, commercial license, priority |
| Studio | $99 | $79/mo | 2,000 | + 4K, seats later, top priority |
| Credit packs | $9/100 · $19/250 · $49/750 | one-time | — | expire 12 mo |

## 9. Success metrics
- **North star:** MRR (target ≥ $15k). ~430 payers @ ~$35 blended ARPU, or ~310 @ $49 (real-estate-led).
- Funnel: visit → first render (activation) → signup → paid. Track each step in PostHog.
- Free→paid conversion target ~3%; gross margin ≥ 75% on paid; free-tier inference cost per signup ≤ ~$0.30.

## 10. Milestones (build order)
1. Attract — landing + editor UI + working render (no paywall).
2. Stripe — subs + credit packs + ledger + watermark/paywall.
3. AWS — deploy app, DB, storage, domain, email.
4. Integrate auth + billing + render end-to-end.
5. Full product — virtual staging, gallery, account/billing, polish.
6. Test — E2E + Stripe test mode + abuse/load.
7. Advertise — launch + ads + content (lead with real-estate virtual staging).

## 11. Risks & mitigations
- Free-tier inference cost blowup → hard caps, low-res, shared queue, WAF, verified email.
- Output quality/consistency → curated prompts, negative prompts, strength slider, upscaler.
- Crowded market → win on UX + real-estate niche + speed + pricing.
- Provider dependency → `RenderProvider` abstraction + fallback; self-host later.
- Legal: real-estate virtual staging must be disclosed as digitally altered → built-in "virtually staged" label/watermark option; ToS, privacy, content moderation, output commercial-use rights.

## 12. Dependencies / accounts to create
AWS · Stripe · Replicate or fal.ai · Auth (Clerk/Cognito) · SES (or Resend) · PostHog · domain registrar.
