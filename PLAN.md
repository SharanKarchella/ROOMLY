# Project Plan — AI Room Redesign SaaS ("InteriorAI-style", own UI)

**Goal:** Build an AI interior-design web app (upload a room photo → AI restyles / stages it) with a completely original UI. Target **≥ $15k MRR**. Managed AI inference, AWS hosting, Stripe billing (subscriptions + credit packs), custom domain. Plan first, build later.

**Status:** Planning. Nothing built yet.
**Key decisions locked:** Managed inference API · serve all segments (lead ads with real-estate virtual staging) · hybrid pricing (subscriptions + credits).

---

## 1. What the product does (scope)

Core loop (this is the whole business in one sentence):
> Upload a room photo → pick a **room type** + **style** (or type a prompt) → AI returns redesigned images that keep the room's structure → download / save / share.

### Generation modes (ship in order)
1. **Restyle a furnished room** — keep walls/windows/layout, change the decor/style. *(MVP core)*
2. **Virtual staging** — empty room → furnished. *(The real-estate money maker — Phase 3)*
3. **Sketch / floorplan → render** — later.
4. **Exterior / garden / facade** — later.

### MVP feature set (v1)
- Photo upload (drag-drop + mobile camera)
- Room-type selector (living room, bedroom, kitchen, bathroom, office, etc.)
- Style picker as visual cards (Modern, Scandinavian, Minimalist, Industrial, Japandi, Coastal, Boho, Luxury, etc.)
- Optional free-text prompt + "creativity / change strength" slider
- 1–4 variations per run
- Before/after reveal slider
- Download + render history/gallery
- Free tier (watermark, slow shared queue, low-res, daily cap) → paid tiers (fast, HD, private, no watermark)

### Explicitly NOT in v1 (avoid scope creep)
Team seats, public API, mobile apps, 3D, AR, real product/furniture shopping links. All are post-PMF.

---

## 2. The core AI pipeline (the heart of it)

The hard part is **keeping the room's geometry** (walls, windows, perspective) while changing the look. Three viable approaches via managed APIs:

| Approach | How | Verdict |
|---|---|---|
| **Instruction image-edit (Flux.1 Kontext)** | "Restyle this room as Scandinavian, keep layout." | **Recommended start** — best quality/effort ratio, preserves structure, simple |
| **ControlNet (depth / MLSD lines) + SDXL** | Extract depth/edges from photo, generate constrained to them | Reliable, classic, more knobs; good fallback/comparison |
| **img2img low-denoise** | Re-diffuse the photo lightly | Simplest but drifts; only for "subtle" mode |

**Recommendation:** Start with a hosted **Flux Kontext** (image-editing) model for restyle, and a **segmentation + inpainting** flow for virtual staging (mask the empty floor/walls, inpaint furniture). Expose a single "change strength" slider to the user; map it to model params behind the scenes.

**Providers (managed):** [Replicate](https://replicate.com) and [fal.ai](https://fal.ai) both host Flux Kontext, SDXL+ControlNet, depth (Depth-Anything), and segmentation models with **webhook callbacks** (critical — see architecture). Use one as primary, keep the call behind a `RenderProvider` interface so you can swap or add self-hosting later.

**Cost/render (planning estimate):** ~**$0.01–0.05** per image depending on model/resolution. Budget **$0.03** average.

**Quality levers to build:**
- Curated prompt templates per (style × room type) — this is your secret sauce; users shouldn't have to prompt well.
- Negative prompts to kill artifacts.
- Auto-upscale step for paid HD/4K.
- Safety filter (provider-side + a moderation check) to block NSFW/abuse.

---

## 3. Target users & positioning

Serve everyone, but **lead acquisition with the segment that pays most**:

| Segment | Job-to-be-done | Willingness to pay | Role in plan |
|---|---|---|---|
| **Real-estate agents** | Stage listings cheaply/fast (vs $$ physical staging) | **High ($49–99/mo)** | **Ad wedge** — best ROI, fewest customers needed |
| Homeowners / renters | "What could my room look like?" reno inspiration | Low–mid ($12–19/mo) | Volume + SEO + viral free tier |
| Interior designers | Fast client concepting | Mid ($29–49/mo) | Sticky, word-of-mouth |

**Why lead with real estate:** virtual staging has obvious ROI and high-intent search terms, so paid ads convert far better and you hit $15k MRR with ~300 customers instead of ~800. Consumers still flow in via the free tier and SEO and fund virality.

---

## 4. Monetization & the path to $15k MRR

### Pricing (hybrid: subscriptions = MRR engine, credits = upside)

| Tier | Price (mo) | Annual | Renders/mo | Key perks |
|---|---|---|---|---|
| **Free** | $0 | — | ~6/day (shared slow queue) | Watermark, low-res, public, restyle only |
| **Starter** | $19 | $15/mo | 150 | No watermark, HD, private, all styles |
| **Pro** | $49 | $39/mo | 600 | + Virtual staging, commercial license, priority queue, bulk |
| **Studio** | $99 | $79/mo | 2,000 | + 4K, multiple seats later, top priority |
| **Credit packs** | $9 / 100 · $19 / 250 · $49 / 750 | one-time | — | Top-ups for any tier; expire in 12 mo |

> Caps are intentionally generous; **real usage is a fraction of the cap**, so blended gross margin stays high (~75–85%) even with managed inference.

### How $15k MRR actually happens (3 scenarios)

| Path | Mix | Paying customers needed | Notes |
|---|---|---|---|
| Consumer-led | mostly Starter $19 | **~790** | Needs a big top-of-funnel / lots of ad spend |
| **Balanced (target)** | blended ARPU ≈ $35 | **~430** | Starter + Pro mix + credit revenue on top |
| Real-estate-led | mostly Pro $49 | **~310** | Fastest; lower volume; best ad ROI |

**Funnel math (balanced):** freemium AI tools convert ~2–4% free→paid. At 3% → **~430 payers ≈ ~14,000 free signups**, plus credit revenue stacked on top. That's the number ads + SEO + virality must produce.

### Free-tier strategy (acquisition + cost control)
- First render **without forcing signup** (activation), gate **download/HD** behind signup → high signup rate.
- Watermark + "Made with [Brand]" on free outputs = built-in viral loop.
- Hard caps: ~6 renders/day, low-res, shared slow queue, require verified email. This bounds your free-tier inference cost (treat it as CAC, ~$0.10–0.30/signup).

---

## 5. Tech stack & architecture

### Stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js (React) + TypeScript + Tailwind + shadcn/ui** | Fast, SEO-friendly (SSR for landing/programmatic pages), great DX |
| Backend | Next.js API routes + a thin worker | One codebase to start; split out worker for render jobs |
| DB | **PostgreSQL** (AWS RDS or Aurora Serverless v2) | Relational data: users, subs, credits, jobs, images |
| Auth | **Clerk or Auth.js** (or AWS Cognito if all-in AWS) | Clerk = fastest; Cognito = AWS-native |
| Storage | **S3** (uploads + outputs) + **CloudFront** CDN | Cheap, scalable image storage/delivery |
| Async jobs | **SQS** + worker (Lambda or small Fargate task) | Renders are async (5–30s); never block requests |
| Payments | **Stripe** (Checkout + Billing + Portal) | Subscriptions + one-time credit packs |
| Email | **AWS SES** (or Resend) | Verification, receipts, lifecycle |
| Analytics | **PostHog** | Funnels, conversion, A/B |
| Image utils | **sharp** | Watermarks, thumbnails, resizing |

### Render flow (the important diagram, in words)
1. Browser gets an **S3 presigned URL** → uploads photo directly to S3.
2. Browser calls `POST /render` → backend **checks credits/quota** → writes a `job` row (status `queued`) → enqueues to **SQS** → calls the **managed API with a webhook URL** → returns `jobId` immediately.
3. Provider finishes → hits your **webhook** → worker downloads result, watermarks (if free), stores in S3, sets job `done`, decrements credits.
4. Frontend shows progress via **polling or SSE** → renders the before/after.

This decouples slow GPU work from web requests and keeps costs metered per credit.

### Provider abstraction
Wrap inference behind a `RenderProvider` interface (`restyle()`, `stage()`). Lets you A/B providers, add fallback on outage, and migrate hot paths to self-hosted GPUs later without touching product code.

---

## 6. AWS infrastructure

| Service | Use |
|---|---|
| **Route 53** | DNS for your domain |
| **ACM** | Free TLS certs |
| **CloudFront** | CDN for app + images |
| **S3** | Uploaded photos + generated images (lifecycle-expire free-tier outputs) |
| **App Runner** *or* **Amplify Hosting** *or* **ECS Fargate** | Host the Next.js app (App Runner = simplest container path; Amplify = easiest Next SSR) |
| **RDS Postgres / Aurora Serverless v2** | Primary database |
| **SQS** | Render job queue |
| **Lambda** | Webhook handler + render worker |
| **SES** | Transactional email |
| **Secrets Manager** | Stripe / provider / DB secrets |
| **CloudWatch** | Logs, metrics, alarms |
| **WAF + rate limiting** | Protect free tier from abuse/bots (cost control) |

**AWS cost at small scale (excl. inference):** ~**$100–300/mo** (RDS ~$30–60, app hosting ~$25–50, S3+CloudFront ~$20–50, SES/SQS/misc small). **Inference is the variable cost** and scales with usage (~$0.03/render).

> **Speed alternative:** if you want to launch faster than AWS-native takes, run frontend on Vercel + Supabase (Postgres+Auth+Storage) + provider webhooks, and migrate to full AWS once revenue justifies it. You chose AWS, so the plan above is AWS-native — just flagging the accelerator.

---

## 7. Stripe integration

**Products / prices:**
- Recurring: Starter / Pro / Studio (monthly + annual price IDs).
- One-time: credit packs (100 / 250 / 750).

**Flows:**
- **Stripe Checkout** for new subscriptions & credit purchases.
- **Customer Portal** for upgrades/downgrades/cancels/payment method (don't build billing UI).
- **Stripe Tax** for VAT/sales tax.

**Webhooks → sync to your DB:**
| Event | Action |
|---|---|
| `checkout.session.completed` | Activate sub or add purchased credits |
| `customer.subscription.created/updated/deleted` | Set plan + status |
| `invoice.paid` | Grant/reset that month's credit allotment |
| `invoice.payment_failed` | Dunning state, restrict access |

**Credits:** store a `credit_balance` per user; monthly allotment refills on `invoice.paid`; packs add on purchase; each render decrements. Start with this simple model (avoid Stripe metered billing until you need it).

---

## 8. UI/UX direction (deliberately different from InteriorAI)

InteriorAI is dense/utilitarian. Go for a **clean "design studio" feel**:
- **Canvas-centric editor:** big central image with a **before/after reveal slider**; left rail = visual **style moodboard cards**; right rail = room type, variations, strength slider, "Generate."
- **Instant gratification:** one free render before signup; results animate in.
- **Mobile-first** (people shoot rooms on phones).
- **Aesthetic:** airy editorial light theme *or* premium dark "studio" — pick one and make it polished (good typography, generous spacing, smooth transitions). This is a visual product; the UI *is* the marketing.
- Public gallery / community page (SEO + social proof + virality from watermarked shares).

*(Can produce wireframes / a clickable mockup on request.)*

---

## 9. Domain & branding

Name candidates (verify availability + trademark before committing — avoid anything close to "InteriorAI"):
**Roomify, ReRoom, Restyle, Reverie, Roomy, Nestai, Decora, Hestia, Stagely, Roomscape.**

Domain strategy: prefer a clean `.com`; `.ai` acceptable and on-brand. I can run availability + trademark checks when you pick favorites.

---

## 10. Build roadmap (phased)

| Phase | Timeline* | Deliverable |
|---|---|---|
| **0 — Setup** | Week 0–1 | Name/domain, accounts (AWS, Stripe, Replicate/fal, PostHog), design system, repo, CI |
| **1 — Render MVP** | Week 1–3 | Upload → style → restyle render → download. Provider integration + webhook. No paywall yet |
| **2 — Accounts + billing** | Week 3–5 | Auth, credits ledger, free/paid quotas, watermark, Stripe Checkout + Portal + webhooks |
| **3 — Polish + staging** | Week 5–7 | Virtual staging mode, before/after slider, history/gallery, variations, SEO landing pages |
| **4 — Launch** | Week 7–8 | Waitlist, Product Hunt, analytics, first ad campaigns, content |
| **5 — Scale** | Ongoing | Programmatic SEO, referral, pricing A/B, optimize/self-host inference, team seats |

\*Rough estimate for a focused solo dev working with Claude; compresses with more hands.

---

## 11. Go-to-market (advertise later, but build the funnel now)

- **SEO (compounding):** programmatic pages — "[Style] [room] design ideas", "virtual staging for real estate agents", free mini-tools. Public gallery indexes well.
- **Free-tier virality:** watermarked, shareable before/afters; "Made with [Brand]".
- **Paid ads:** Google high-intent ("virtual staging", "redesign my living room") → best for real estate; Pinterest/Instagram/TikTok for visual before/after reels → consumers.
- **Communities:** real-estate agent FB groups, r/RealEstate, r/InteriorDesign, designer Slacks.
- **Referral / affiliate:** give credits for referrals; affiliate % for agents/influencers.

---

## 12. Costs & break-even

- **Fixed monthly (small scale):** ~$100–300 AWS + ~$20–50 tools (PostHog, email, etc.).
- **Variable:** inference ~$0.03/render + Stripe 2.9% + $0.30/txn.
- **Gross margin:** ~75–85% on paid plans (usage well under caps).
- **Break-even:** a few dozen paying customers cover fixed costs; everything past that is mostly margin → the model scales cleanly to $15k MRR.

---

## 13. Legal / compliance / risk

- **ToS + Privacy Policy + Refund Policy** (GDPR/CCPA). User grants license to process uploads; you delete on request.
- **Real-estate disclosure:** virtually staged/edited listing photos **must be disclosed** under most MLS rules — offer a "virtually staged" label/watermark option. Important for that segment's trust + compliance.
- **Content moderation:** provider safety filters + your own NSFW/abuse check; ToS prohibits illegal/abusive use.
- **Output rights:** confirm each model's license on Replicate/fal allows commercial use; surface "commercial license" only on paid tiers.
- **Data retention:** auto-expire free-tier images (S3 lifecycle); let paid users delete.

---

## 14. Key risks & mitigations

| Risk | Mitigation |
|---|---|
| Free-tier inference cost blowup | Hard daily caps, low-res, shared queue, WAF/bot protection, require verified email |
| Output quality/consistency | Curated per-style prompt templates, negative prompts, strength slider, upscaler |
| Crowded market (InteriorAI, ReimagineHome, many clones) | Win on UX + real-estate niche + speed + pricing; original UI |
| Provider dependency (price/uptime) | `RenderProvider` abstraction, fallback provider, optional self-host later |
| Churn | Annual plans, credit packs, ongoing new styles, lifecycle email |

---

## Immediate next steps (Phase 0)
1. Pick a name → check domain + trademark.
2. Decide auth (Clerk vs Cognito) and app-hosting (App Runner vs Amplify).
3. Open accounts: AWS, Stripe, Replicate/fal, PostHog.
4. Lock the v1 style list + room types (drives prompt templates).
5. Scaffold repo + design system (when we move from planning to building).
