import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhook } from '@clerk/nextjs/webhooks';
import { prisma, isUniqueConstraintError } from '@/lib/db';
import { grantCredits } from '@/lib/credits';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest): Promise<NextResponse> {
  let evt: Awaited<ReturnType<typeof verifyWebhook>>;
  try {
    evt = await verifyWebhook(req);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  if (evt.type !== 'user.created') {
    return NextResponse.json({ ok: true });
  }

  const { id: clerkId, email_addresses, first_name, last_name, primary_email_address_id } = evt.data;

  const primaryEmail = email_addresses.find(
    (e) => e.id === primary_email_address_id
  )?.email_address;

  if (!primaryEmail) {
    return NextResponse.json({ error: 'No primary email' }, { status: 400 });
  }

  const name = [first_name, last_name].filter(Boolean).join(' ') || null;

  let user;
  try {
    user = await prisma.user.upsert({
      where: { clerkId },
      create: { clerkId, email: primaryEmail, name, creditBalance: 0 },
      update: {},
    });
  } catch (err) {
    // A row with this email already exists (e.g. re-signup after the Clerk
    // account was deleted) — link the new Clerk ID instead of failing, which
    // would make Clerk retry this webhook forever.
    if (!isUniqueConstraintError(err)) throw err;
    user = await prisma.user.update({
      where: { email: primaryEmail },
      data: { clerkId },
    });
  }

  const existingBonus = await prisma.creditTransaction.findFirst({
    where: { userId: user.id, reason: 'signup_bonus' },
  });

  if (!existingBonus) {
    await grantCredits(user.id, 3, 'signup_bonus');
  }

  return NextResponse.json({ ok: true });
}
