import { NextRequest, NextResponse } from 'next/server';
import { getAlertStore } from '@/lib/alert-store';
import { validateBroadcastAlertInput } from '@/lib/alerts';
import {
  containsUnsafeMarkup,
  isRequestAdminAuthorized,
  sanitizePlainText,
} from '@/lib/admin-auth';
import { getCategoryInfo } from '@/lib/news-data';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      { error: 'Administrator authentication is required to broadcast alerts.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const cleanTitle = sanitizePlainText(String(body.title ?? ''), 160);
    const cleanSummary = sanitizePlainText(String(body.summary ?? ''), 320);

    if (containsUnsafeMarkup(cleanTitle) || containsUnsafeMarkup(cleanSummary)) {
      return NextResponse.json(
        { error: 'Unsafe script or markup sequences are not permitted in alerts.' },
        { status: 400 }
      );
    }

    const validation = validateBroadcastAlertInput({
      title: cleanTitle,
      summary: cleanSummary,
      category: body.category,
      severity: body.severity,
      location: body.location,
      articleSlug: body.articleSlug,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const catInfo = getCategoryInfo(body.category);
    const store = getAlertStore();
    const result = store.broadcastAlert({
      title: cleanTitle,
      summary: cleanSummary,
      category: body.category,
      severity: body.severity,
      location:
        typeof body.location === 'string' && body.location.trim()
          ? sanitizePlainText(body.location, 80)
          : catInfo?.deskLocation ?? 'Global Desk',
      articleSlug:
        typeof body.articleSlug === 'string' &&
        /^[a-z0-9][a-z0-9-]{2,140}$/.test(body.articleSlug.trim())
          ? body.articleSlug.trim()
          : undefined,
      sourceDesk: `${catInfo?.name ?? 'Breaking'} Wire Desk`,
    });

    return NextResponse.json(
      {
        alert: result.alert,
        deliveries: result.deliveries,
        subscriberCount: store.getSubscriberCount(),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to publish breaking news alert.' },
      { status: 400 }
    );
  }
}
