import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isRequestAdminAuthorized, safeTimingEqual } from '@/lib/admin-auth';
import { getAllArticles } from '@/lib/article-store';
import {
  newsletterStore,
  validateNewsletterInput,
  type NewsletterCadence,
} from '@/lib/newsletter-store';
import type { CategorySlug } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function createNewsletterToken(email: string): string {
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    process.env.ADMIN_API_SECRET?.trim() ||
    'flash-newss-newsletter-hmac';
  return crypto
    .createHmac('sha256', secret)
    .update(email.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
}

export function GET() {
  const topHeadlines = getAllArticles()
    .slice(0, 5)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      category: a.category,
      readTimeMinutes: a.readTimeMinutes,
    }));

  return NextResponse.json({
    ok: true,
    subscriberCount: newsletterStore.count(),
    digestDate: new Date().toISOString().slice(0, 10),
    previewHeadlines: topHeadlines,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      cadence?: NewsletterCadence;
      categories?: CategorySlug[];
    };

    const check = validateNewsletterInput(body);
    if (!check.valid || !check.normalizedEmail) {
      return NextResponse.json(
        { ok: false, error: check.error ?? 'Invalid email subscription request.' },
        { status: 400 }
      );
    }

    const subscription = newsletterStore.upsert({
      email: check.normalizedEmail,
      cadence: body.cadence,
      categories: body.categories,
    });

    const previewHeadlines = getAllArticles()
      .filter((a) => subscription.categories.includes(a.category))
      .slice(0, 4)
      .map((a) => ({
        slug: a.slug,
        title: a.title,
        category: a.category,
      }));

    return NextResponse.json(
      {
        ok: true,
        subscription,
        unsubscribeToken: createNewsletterToken(check.normalizedEmail),
        subscriberCount: newsletterStore.count(),
        previewHeadlines,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not process daily newsletter request.' },
      { status: 400 }
    );
  }
}

export function DELETE(req: NextRequest) {
  const email = (req.nextUrl.searchParams.get('email') ?? '').trim().toLowerCase();
  const token = (req.nextUrl.searchParams.get('token') ?? '').trim();
  if (!email) {
    return NextResponse.json({ ok: false, error: 'Email parameter is required.' }, { status: 400 });
  }
  const expectedToken = createNewsletterToken(email);
  const tokenValid = Boolean(token && safeTimingEqual(token, expectedToken));
  if (!tokenValid && !isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: 'Valid unsubscribe token or administrator session is required.' },
      { status: 401 }
    );
  }
  const removed = newsletterStore.remove(email);
  return NextResponse.json({ ok: true, removed, subscriberCount: newsletterStore.count() });
}
