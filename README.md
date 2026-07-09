# Roomly — AI Room Redesign

Upload a photo of your room, pick a style, and get a photorealistic AI redesign in ~10 seconds — keeping your walls, windows, and layout exactly where they are.

Built end-to-end in Cursor for the Cursor Hackathon.

## What it does

- **Editor** — upload a room photo, choose from 8 design styles (Modern, Scandinavian, Minimalist, Industrial, Japandi, Coastal, Bohemian, Luxury), tune change strength, and compare results with a before/after slider
- **Async render pipeline** — photo uploads go straight to object storage via presigned URLs; renders run on Replicate (Flux Kontext Pro) and come back via webhook; the browser gets the result over Server-Sent Events. Nothing polls, nothing blocks
- **Billing** — Stripe Checkout subscriptions ($19/$49/$99 tiers) and one-time credit packs, with a Customer Portal for self-serve management
- **Credit ledger** — every credit movement is a transaction row keyed on the Stripe event ID, so replayed webhooks can never double-credit; render spends are deducted atomically with render creation
- **Free tier** — watermarked renders, daily cap; HD downloads gated behind a plan

## Architecture

```
browser ── presigned PUT ──> R2 (object storage)
   │
   ├─ POST /api/renders ──> create render row + atomic credit deduction
   │                          └──> Replicate (Flux Kontext Pro)
   │                                  └── webhook ──> watermark (sharp) ──> R2 ──> render DONE
   └─ GET /api/renders/:id/stream (SSE) <────────────────────────────────────────────┘
```

AI inference sits behind a `RenderProvider` interface (`lib/render-provider/`), so swapping Replicate for fal.ai is a one-file change.

## Stack

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui · PostgreSQL via Prisma · Clerk (auth) · Cloudflare R2 (S3-compatible storage) · Replicate (inference) · Stripe (billing) · sharp (watermarking)

## Running locally

```bash
npm install
npx prisma migrate dev
npm run dev
```

Requires a `.env` with database, Clerk, R2, Replicate, and Stripe keys (see `CLAUDE.md` for the full list). Render completion arrives via webhook, so local development needs a public tunnel (e.g. ngrok) with `APP_URL` and the Replicate/Stripe/Clerk webhook endpoints pointed at it.

Stripe runs in test mode — use card `4242 4242 4242 4242` to try the upgrade flow.
