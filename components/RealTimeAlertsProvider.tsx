'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type {
  AlertChannel,
  AlertDeliveryReceipt,
  AlertSeverity,
  AlertSubscription,
  BreakingAlert,
  CategorySlug,
} from '@/lib/types';
import {
  ALL_CATEGORIES,
  doesAlertMatchSubscription,
  mergeUniqueAlerts,
} from '@/lib/alerts';

const CLIENT_ID_KEY = 'flash_newss_client_id_v1';

export type StreamStatus = 'connecting' | 'connected' | 'reconnecting';
export type PushPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

interface SaveSubscriptionParams {
  channels: AlertChannel[];
  email?: string;
  categories: CategorySlug[];
  minSeverity: AlertSeverity;
}

interface BroadcastParams {
  title: string;
  summary: string;
  category: CategorySlug;
  severity: AlertSeverity;
  location?: string;
  articleSlug?: string;
}

interface RealTimeAlertsContextValue {
  alerts: BreakingAlert[];
  deliveries: AlertDeliveryReceipt[];
  subscription: AlertSubscription | null;
  subscriberCount: number;
  streamStatus: StreamStatus;
  pushPermission: PushPermissionState;
  unreadCount: number;
  latestToast: BreakingAlert | null;
  drawerOpen: boolean;
  drawerTab: 'wire' | 'preferences' | 'dispatch';
  openDrawer: (tab?: 'wire' | 'preferences' | 'dispatch') => void;
  closeDrawer: () => void;
  setDrawerTab: (tab: 'wire' | 'preferences' | 'dispatch') => void;
  dismissToast: () => void;
  requestPushPermission: () => Promise<PushPermissionState>;
  sendTestPushNotification: () => Promise<void>;
  saveSubscription: (
    params: SaveSubscriptionParams
  ) => Promise<{ ok: boolean; error?: string }>;
  removeSubscription: () => Promise<void>;
  publishBreakingAlert: (
    params: BroadcastParams
  ) => Promise<{ ok: boolean; error?: string; deliveredCount?: number }>;
}

const RealTimeAlertsContext = createContext<RealTimeAlertsContextValue | null>(null);

function getOrCreateClientId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const generated = `fn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `fn-ephemeral-${Math.random().toString(36).slice(2, 9)}`;
  }
}

function readPushPermission(): PushPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as PushPermissionState;
}

export function RealTimeAlertsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [alerts, setAlerts] = useState<BreakingAlert[]>([]);
  const [deliveries, setDeliveries] = useState<AlertDeliveryReceipt[]>([]);
  const [subscription, setSubscription] = useState<AlertSubscription | null>(null);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('connecting');
  const [pushPermission, setPushPermission] = useState<PushPermissionState>('default');
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestToast, setLatestToast] = useState<BreakingAlert | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'wire' | 'preferences' | 'dispatch'>('wire');

  const subscriptionRef = useRef<AlertSubscription | null>(null);
  const clientIdRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    subscriptionRef.current = subscription;
  }, [subscription]);

  const dispatchBrowserNotification = useCallback(async (alert: BreakingAlert) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const url = alert.articleSlug ? `/article/${alert.articleSlug}` : '/';
    const title = `${alert.severity === 'critical' ? 'BREAKING' : 'FLASH NEWSS'}: ${alert.title}`;

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration('/sw.js');
        if (reg) {
          await reg.showNotification(title, {
            body: alert.summary,
            tag: alert.id,
            data: { url },
          });
          return;
        }
      }
      new Notification(title, { body: alert.summary, tag: alert.id });
    } catch {
      // Ignore Notification dispatch restriction in headless contexts
    }
  }, []);

  // Initialize client ID, push status, service worker, server subscription, and SSE stream lazily on interaction
  useEffect(() => {
    const clientId = getOrCreateClientId();
    clientIdRef.current = clientId;

    let cancelled = false;
    let started = false;
    let eventSource: EventSource | null = null;
    let idleTimer: number | null = null;

    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];

    const cleanupStartTriggers = () => {
      for (const evt of events) {
        window.removeEventListener(evt, startBackgroundServices);
      }
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    const startBackgroundServices = () => {
      if (cancelled || started) return;
      started = true;
      cleanupStartTriggers();

      // Register service worker quietly when supported
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }

      setPushPermission(readPushPermission());

      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
        try {
          const savedRaw = window.localStorage.getItem('flash_newss_alert_sub_v1');
          if (savedRaw) {
            setSubscription(JSON.parse(savedRaw));
          }
        } catch {
          // ignore storage errors
        }
        setStreamStatus('connected');
        return;
      }

      // Load saved server subscription asynchronously
      fetch(`/api/alerts/subscriptions?clientId=${encodeURIComponent(clientId)}`)
        .then(async (res) => {
          if (!res.ok || cancelled) return;
          const data = await res.json();
          if (cancelled) return;
          if (data.subscription) {
            setSubscription(data.subscription);
          }
          if (typeof data.subscriberCount === 'number') {
            setSubscriberCount(data.subscriberCount);
          }
        })
        .catch(() => {
          // Ignore transient startup errors
        });

      // Connect real-time Server-Sent Events stream
      eventSource = new EventSource('/api/alerts/stream');

      eventSource.onopen = () => {
        if (!cancelled) setStreamStatus('connected');
      };

      eventSource.onerror = () => {
        if (!cancelled) setStreamStatus('reconnecting');
      };

      eventSource.addEventListener('init', (event) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((event as MessageEvent).data);
          if (Array.isArray(payload.alerts)) {
            setAlerts((prev) => mergeUniqueAlerts(prev, payload.alerts));
          }
          if (Array.isArray(payload.deliveries)) {
            setDeliveries(payload.deliveries);
          }
          if (typeof payload.subscriberCount === 'number') {
            setSubscriberCount(payload.subscriberCount);
          }
          setStreamStatus('connected');
        } catch {
          // ignore malformed frame
        }
      });

      eventSource.addEventListener('alert:created', (event) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((event as MessageEvent).data);
          const created: BreakingAlert | undefined = payload.alert;
          if (!created) return;

          setAlerts((prev) => mergeUniqueAlerts(prev, [created]));
          if (Array.isArray(payload.deliveries) && payload.deliveries.length > 0) {
            setDeliveries((prev) => [...payload.deliveries, ...prev].slice(0, 30));
          }
          if (typeof payload.subscriberCount === 'number') {
            setSubscriberCount(payload.subscriberCount);
          }

          setUnreadCount((count) => count + 1);

          const activeSub = subscriptionRef.current;
          const matchesUser =
            !activeSub || doesAlertMatchSubscription(created, activeSub);

          if (matchesUser) {
            setLatestToast(created);
            if (toastTimerRef.current) {
              window.clearTimeout(toastTimerRef.current);
            }
            toastTimerRef.current = window.setTimeout(() => {
              setLatestToast(null);
            }, 9000);

            if (activeSub && activeSub.channels.includes('push')) {
              void dispatchBrowserNotification(created);
            }
          }
        } catch {
          // ignore malformed frame
        }
      });
    };

    for (const evt of events) {
      window.addEventListener(evt, startBackgroundServices, { passive: true, once: true });
    }
    idleTimer = window.setTimeout(startBackgroundServices, 14000);

    return () => {
      cancelled = true;
      cleanupStartTriggers();
      if (eventSource) {
        eventSource.close();
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [dispatchBrowserNotification]);

  const openDrawer = useCallback(
    (tab: 'wire' | 'preferences' | 'dispatch' = 'wire') => {
      setDrawerTab(tab);
      setDrawerOpen(true);
      setUnreadCount(0);
    },
    []
  );

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const dismissToast = useCallback(() => {
    setLatestToast(null);
  }, []);

  const requestPushPermission = useCallback(async (): Promise<PushPermissionState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushPermission('unsupported');
      return 'unsupported';
    }
    try {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.register('/sw.js');
      }
      const permission = (await Notification.requestPermission()) as PushPermissionState;
      setPushPermission(permission);
      return permission;
    } catch {
      const current = readPushPermission();
      setPushPermission(current);
      return current;
    }
  }, []);

  const saveSubscription = useCallback(
    async (params: SaveSubscriptionParams) => {
      const clientId = clientIdRef.current || getOrCreateClientId();
      clientIdRef.current = clientId;

      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
        const localSub = {
          clientId,
          channels: params.channels,
          email: params.email,
          categories:
            params.categories.length > 0 ? params.categories : ALL_CATEGORIES,
          minSeverity: params.minSeverity,
          active: true,
          updatedAt: new Date().toISOString(),
        };
        try {
          window.localStorage.setItem(
            'flash_newss_alert_sub_v1',
            JSON.stringify(localSub)
          );
        } catch {
          // ignore storage failure
        }
        setSubscription(localSub);
        return { ok: true };
      }

      try {
        const res = await fetch('/api/alerts/subscriptions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId,
            channels: params.channels,
            email: params.email,
            categories:
              params.categories.length > 0 ? params.categories : ALL_CATEGORIES,
            minSeverity: params.minSeverity,
            active: true,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error ?? 'Could not save preferences.' };
        }
        setSubscription(data.subscription);
        if (typeof data.subscriberCount === 'number') {
          setSubscriberCount(data.subscriberCount);
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while saving alert preferences.' };
      }
    },
    []
  );

  const removeSubscription = useCallback(async () => {
    const clientId = clientIdRef.current || getOrCreateClientId();
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
      try {
        window.localStorage.removeItem('flash_newss_alert_sub_v1');
      } catch {
        // ignore storage failure
      }
      setSubscription(null);
      return;
    }
    try {
      const res = await fetch(
        `/api/alerts/subscriptions?clientId=${encodeURIComponent(clientId)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        const data = await res.json();
        setSubscription(null);
        if (typeof data.subscriberCount === 'number') {
          setSubscriberCount(data.subscriberCount);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const publishBreakingAlert = useCallback(async (params: BroadcastParams) => {
    try {
      const res = await fetch('/api/alerts/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? 'Could not publish alert.' };
      }
      if (data.alert) {
        setAlerts((prev) => mergeUniqueAlerts(prev, [data.alert]));
      }
      return {
        ok: true,
        deliveredCount: Array.isArray(data.deliveries) ? data.deliveries.length : 0,
      };
    } catch {
      return { ok: false, error: 'Network error while publishing alert.' };
    }
  }, []);

  const sendTestPushNotification = useCallback(async () => {
    const sample: BreakingAlert = {
      id: `test-push-${Date.now()}`,
      title: 'Flash Newss Breaking Alert Active',
      summary:
        'Live push and Service Worker breaking news notifications are enabled on this device.',
      category: 'india',
      severity: 'critical',
      location: 'New Delhi',
      publishedAt: new Date().toISOString(),
      sourceDesk: 'Flash Newss Breaking Desk',
    };
    if (readPushPermission() === 'default') {
      await requestPushPermission();
    }
    await dispatchBrowserNotification(sample);
    setLatestToast(sample);
  }, [dispatchBrowserNotification, requestPushPermission]);

  return (
    <RealTimeAlertsContext.Provider
      value={{
        alerts,
        deliveries,
        subscription,
        subscriberCount,
        streamStatus,
        pushPermission,
        unreadCount,
        latestToast,
        drawerOpen,
        drawerTab,
        openDrawer,
        closeDrawer,
        setDrawerTab,
        dismissToast,
        requestPushPermission,
        sendTestPushNotification,
        saveSubscription,
        removeSubscription,
        publishBreakingAlert,
      }}
    >
      {children}
    </RealTimeAlertsContext.Provider>
  );
}

export function useRealTimeAlerts() {
  const ctx = useContext(RealTimeAlertsContext);
  if (!ctx) {
    throw new Error('useRealTimeAlerts must be used inside RealTimeAlertsProvider');
  }
  return ctx;
}
