import { NextRequest, NextResponse } from 'next/server';
import { getAlertStore } from '@/lib/alert-store';
import { validateAlertSubscriptionInput } from '@/lib/alerts';
import type { AlertSubscription } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const clientId = req.nextUrl.searchParams.get('clientId')?.trim();
  const store = getAlertStore();

  if (!clientId) {
    return NextResponse.json({
      subscription: null,
      subscriberCount: store.getSubscriberCount(),
    });
  }

  return NextResponse.json({
    subscription: store.getSubscription(clientId),
    subscriberCount: store.getSubscriberCount(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = validateAlertSubscriptionInput({
      clientId: body.clientId,
      channels: body.channels,
      email: body.email,
      categories: body.categories,
      minSeverity: body.minSeverity,
      active: body.active,
    });

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const clientId =
      typeof body.clientId === 'string' && body.clientId.trim().length > 0
        ? body.clientId.trim()
        : `reader-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const subscription: AlertSubscription = {
      clientId,
      channels: body.channels,
      email: body.channels.includes('email') ? String(body.email).trim() : undefined,
      categories: body.categories,
      minSeverity: body.minSeverity,
      active: body.active !== false,
      updatedAt: new Date().toISOString(),
    };

    const store = getAlertStore();
    const saved = store.upsertSubscription(subscription);

    return NextResponse.json({
      subscription: saved,
      subscriberCount: store.getSubscriberCount(),
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid subscription payload.' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const clientId = req.nextUrl.searchParams.get('clientId')?.trim();
  if (!clientId) {
    return NextResponse.json({ error: 'Missing clientId parameter.' }, { status: 400 });
  }
  const store = getAlertStore();
  store.removeSubscription(clientId);
  return NextResponse.json({
    removed: true,
    subscriberCount: store.getSubscriberCount(),
  });
}
