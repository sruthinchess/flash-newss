import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AlertDeliveryReceipt,
  AlertSubscription,
  BreakingAlert,
} from './types';
import { doesAlertMatchSubscription, mergeUniqueAlerts } from './alerts';

interface PersistedState {
  alerts: BreakingAlert[];
  subscriptions: Record<string, AlertSubscription>;
  deliveries: AlertDeliveryReceipt[];
}

const INITIAL_ALERTS: BreakingAlert[] = [
  {
    id: 'alert-ai-workstation-001',
    title: 'Desktop AI Workstations Cross 128GB Unified Memory Barrier',
    summary:
      'Compact 145W desktop systems hit 42 tokens/sec on 70B models locally, accelerating enterprise migration from cloud APIs.',
    category: 'artificial-intelligence',
    severity: 'critical',
    location: 'Austin, United States',
    articleSlug: 'desktop-ai-workstations-cross-128gb-unified-memory-barrier',
    publishedAt: '2026-11-19T18:10:00Z',
    sourceDesk: 'Artificial Intelligence Desk',
  },
  {
    id: 'alert-gold-reserves-002',
    title: 'Central Bank Gold Purchases Top 1,100 Metric Tons Over 12 Months',
    summary:
      'Sovereign reserve boards across Europe, Asia, and Latin America accelerate physical bullion accumulation and domestic vaulting.',
    category: 'business',
    severity: 'high',
    location: 'Frankfurt, Germany',
    articleSlug: 'central-banks-push-annual-gold-purchases-past-1100-metric-tons',
    publishedAt: '2026-11-19T16:45:00Z',
    sourceDesk: 'Business Desk',
  },
  {
    id: 'alert-india-rail-003',
    title: 'India Western High-Speed Rail Completes Elevated Viaduct Trials at 320 km/h',
    summary:
      'Digital automatic train protection cleared 3-minute headway certification across coastal viaduct segments linking Mumbai and western industrial hubs.',
    category: 'india',
    severity: 'high',
    location: 'Mumbai, India',
    articleSlug: 'india-western-high-speed-rail-corridor-completes-elevated-viaduct-trials',
    publishedAt: '2026-11-19T15:20:00Z',
    sourceDesk: 'India Desk',
  },
  {
    id: 'alert-telangana-gcc-004',
    title: 'Hyderabad Financial District Adds 40 Global Capability Centers Alongside Metro Expansion',
    summary:
      'Semiconductor design, life sciences analytics, and cloud engineering hubs accelerate expansion across western Hyderabad.',
    category: 'telangana',
    severity: 'standard',
    location: 'Hyderabad, India',
    articleSlug: 'hyderabad-financial-district-adds-40-global-capability-centers-metro-link',
    publishedAt: '2026-11-19T13:30:00Z',
    sourceDesk: 'Telangana Desk',
  },
];

const DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'flash-newss-alerts-state.json')
  : path.join(process.cwd(), '.data', 'alerts-state.json');

class AlertStore {
  private emitter = new EventEmitter();
  private state: PersistedState;

  constructor() {
    this.emitter.setMaxListeners(100);
    this.state = this.loadState();
  }

  private loadState(): PersistedState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        return {
          alerts: Array.isArray(parsed.alerts) && parsed.alerts.length > 0
            ? mergeUniqueAlerts(INITIAL_ALERTS, parsed.alerts)
            : [...INITIAL_ALERTS],
          subscriptions:
            parsed.subscriptions && typeof parsed.subscriptions === 'object'
              ? parsed.subscriptions
              : {},
          deliveries: Array.isArray(parsed.deliveries) ? parsed.deliveries.slice(0, 50) : [],
        };
      }
    } catch {
      // Fallback cleanly to initial seed alerts
    }
    return {
      alerts: [...INITIAL_ALERTS],
      subscriptions: {},
      deliveries: [],
    };
  }

  private persistState() {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch {
      // Ignore disk errors in read-only runtimes; in-memory state stays authoritative
    }
  }

  getAlerts(): BreakingAlert[] {
    return this.state.alerts;
  }

  getDeliveries(limit = 20): AlertDeliveryReceipt[] {
    return this.state.deliveries.slice(0, limit);
  }

  getSubscription(clientId: string): AlertSubscription | null {
    return this.state.subscriptions[clientId] ?? null;
  }

  getSubscriberCount(): number {
    return Object.values(this.state.subscriptions).filter((s) => s.active).length;
  }

  upsertSubscription(sub: AlertSubscription): AlertSubscription {
    this.state.subscriptions[sub.clientId] = sub;
    this.persistState();
    return sub;
  }

  removeSubscription(clientId: string): boolean {
    if (!(clientId in this.state.subscriptions)) return false;
    delete this.state.subscriptions[clientId];
    this.persistState();
    return true;
  }

  broadcastAlert(
    alert: Omit<BreakingAlert, 'id' | 'publishedAt'> & { id?: string; publishedAt?: string }
  ): { alert: BreakingAlert; deliveries: AlertDeliveryReceipt[] } {
    const now = alert.publishedAt ?? new Date().toISOString();
    const created: BreakingAlert = {
      ...alert,
      id: alert.id ?? `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      publishedAt: now,
    };

    this.state.alerts = mergeUniqueAlerts(this.state.alerts, [created]).slice(0, 40);

    // Match active server-side subscriptions and record real delivery dispatches
    const newDeliveries: AlertDeliveryReceipt[] = [];
    for (const sub of Object.values(this.state.subscriptions)) {
      if (!doesAlertMatchSubscription(created, sub)) continue;
      if (sub.channels.includes('email') && sub.email) {
        newDeliveries.push({
          id: `del-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          alertId: created.id,
          channel: 'email',
          target: sub.email,
          status: 'queued',
          timestamp: now,
        });
      }
      if (sub.channels.includes('push')) {
        newDeliveries.push({
          id: `del-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          alertId: created.id,
          channel: 'push',
          target: `Device (${sub.clientId.slice(0, 8)})`,
          status: 'dispatched',
          timestamp: now,
        });
      }
    }

    if (newDeliveries.length > 0) {
      this.state.deliveries = [...newDeliveries, ...this.state.deliveries].slice(0, 50);
    }

    this.persistState();
    this.emitter.emit('alert:created', { alert: created, deliveries: newDeliveries });

    return { alert: created, deliveries: newDeliveries };
  }

  onAlertCreated(
    listener: (payload: { alert: BreakingAlert; deliveries: AlertDeliveryReceipt[] }) => void
  ): () => void {
    this.emitter.on('alert:created', listener);
    return () => {
      this.emitter.off('alert:created', listener);
    };
  }
}

declare global {
  var __flashNewssAlertStore: AlertStore | undefined;
}

export function getAlertStore(): AlertStore {
  if (!globalThis.__flashNewssAlertStore) {
    globalThis.__flashNewssAlertStore = new AlertStore();
  }
  return globalThis.__flashNewssAlertStore;
}
