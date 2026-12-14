import { NextResponse } from 'next/server';
import { getAlertStore } from '@/lib/alert-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = getAlertStore();
  return NextResponse.json({
    alerts: store.getAlerts(),
    deliveries: store.getDeliveries(15),
    subscriberCount: store.getSubscriberCount(),
  });
}
