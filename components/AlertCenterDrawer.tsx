'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Mail,
  Radio,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/site-constants';
import {
  ALL_CATEGORIES,
  SEVERITY_META,
  filterAlertsByPreferences,
  validateAlertSubscriptionInput,
  validateBroadcastAlertInput,
} from '@/lib/alerts';
import { formatShortTimeUtc } from '@/lib/discover';
import type { AlertChannel, AlertSeverity, CategorySlug } from '@/lib/types';
import { useRealTimeAlerts } from './RealTimeAlertsProvider';

const SEVERITIES: AlertSeverity[] = ['critical', 'high', 'standard'];

export function AlertCenterDrawer() {
  const {
    alerts,
    deliveries,
    subscription,
    streamStatus,
    pushPermission,
    drawerOpen,
    drawerTab,
    closeDrawer,
    setDrawerTab,
    requestPushPermission,
    sendTestPushNotification,
    saveSubscription,
    removeSubscription,
    publishBreakingAlert,
  } = useRealTimeAlerts();

  // Preferences form state keyed by subscription updates so direct-open to 'preferences' is always hydrated
  const [prefDraft, setPrefDraft] = useState<{
    syncKey: string;
    channels: AlertChannel[];
    email: string;
    selectedCategories: CategorySlug[];
    minSeverity: AlertSeverity;
  }>({
    syncKey: 'initial',
    channels: ['push'],
    email: '',
    selectedCategories: ALL_CATEGORIES,
    minSeverity: 'high',
  });

  const currentSyncKey = subscription
    ? `${subscription.clientId}:${subscription.updatedAt}`
    : 'none';
  const effectiveChannels =
    prefDraft.syncKey === currentSyncKey
      ? prefDraft.channels
      : (subscription?.channels ?? ['push']);
  const effectiveEmail =
    prefDraft.syncKey === currentSyncKey
      ? prefDraft.email
      : (subscription?.email ?? '');
  const effectiveCategories =
    prefDraft.syncKey === currentSyncKey
      ? prefDraft.selectedCategories
      : (subscription?.categories ?? ALL_CATEGORIES);
  const effectiveMinSeverity =
    prefDraft.syncKey === currentSyncKey
      ? prefDraft.minSeverity
      : (subscription?.minSeverity ?? 'high');

  const updatePrefDraft = (
    updater: (prev: {
      channels: AlertChannel[];
      email: string;
      selectedCategories: CategorySlug[];
      minSeverity: AlertSeverity;
    }) => {
      channels: AlertChannel[];
      email: string;
      selectedCategories: CategorySlug[];
      minSeverity: AlertSeverity;
    }
  ) => {
    setPrefDraft((prev) => {
      const base =
        prev.syncKey === currentSyncKey
          ? prev
          : {
              syncKey: currentSyncKey,
              channels: subscription?.channels ?? ['push'],
              email: subscription?.email ?? '',
              selectedCategories: subscription?.categories ?? ALL_CATEGORIES,
              minSeverity: subscription?.minSeverity ?? 'high',
            };
      return {
        syncKey: currentSyncKey,
        ...updater(base),
      };
    });
  };

  const [prefError, setPrefError] = useState<string | null>(null);
  const [prefMessage, setPrefMessage] = useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Dispatch Desk form state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastSummary, setBroadcastSummary] = useState('');
  const [broadcastCategory, setBroadcastCategory] = useState<CategorySlug>('world');
  const [broadcastSeverity, setBroadcastSeverity] = useState<AlertSeverity>('critical');
  const [broadcastLocation, setBroadcastLocation] = useState('');
  const router = useRouter();
  const [broadcastError, setBroadcastError] = useState<string | null>(null);
  const [broadcastSuccess, setBroadcastSuccess] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [generatingHourly, setGeneratingHourly] = useState(false);
  const [liveTrends, setLiveTrends] = useState<
    {
      topic: string;
      region: 'US' | 'IN';
      trafficLabel: string;
      category: CategorySlug;
      headline: string;
      newsSource: string;
    }[]
  >([]);
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [selectedTrendTopic, setSelectedTrendTopic] = useState<string>('');
  const [hourlyStatus, setHourlyStatus] = useState<{
    lastPublishedAt: string | null;
    nextScheduledAt: string;
    totalGenerated: number;
  } | null>(null);
  const [hourlyFeedback, setHourlyFeedback] = useState<{
    ok: boolean;
    message: string;
    articleUrl?: string;
    imageCredit?: string;
  } | null>(null);

  useEffect(() => {
    if (!drawerOpen || drawerTab !== 'dispatch') return;
    let active = true;
    const loadTrends = async () => {
      setLoadingTrends(true);
      try {
        const res = await fetch('/api/trending-live', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          trends?: {
            topic: string;
            region: 'US' | 'IN';
            trafficLabel: string;
            category: CategorySlug;
            headline: string;
            newsSource: string;
          }[];
          publishStatus?: {
            lastPublishedAt: string | null;
            nextScheduledAt: string;
            totalGenerated: number;
          };
        };
        if (!active) return;
        if (Array.isArray(data.trends)) {
          setLiveTrends(data.trends.slice(0, 6));
        }
        if (data.publishStatus) {
          setHourlyStatus(data.publishStatus);
        }
      } catch {
        // Keep drawer interactive if trends endpoint is temporarily slow
      } finally {
        if (active) setLoadingTrends(false);
      }
    };
    void loadTrends();
    return () => {
      active = false;
    };
  }, [drawerOpen, drawerTab]);

  const handlePublishHourlyNow = async () => {
    setGeneratingHourly(true);
    setHourlyFeedback(null);
    try {
      const res = await fetch('/api/cron/hourly-publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          selectedTrendTopic ? { topic: selectedTrendTopic } : {}
        ),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        articleUrl?: string;
        imageCredit?: string;
        published?: {
          title: string;
          wordCount: number;
          imageWidth: number;
          imageHeight: number;
          trendingQuery?: string;
        };
        status?: {
          lastPublishedAt: string | null;
          nextScheduledAt: string;
          totalGenerated: number;
        };
      };
      if (!res.ok || !data.ok || !data.published) {
        setHourlyFeedback({
          ok: false,
          message: data.error ?? 'Hourly trending report generation failed.',
        });
      } else {
        if (data.status) setHourlyStatus(data.status);
        setHourlyFeedback({
          ok: true,
          message: `Published & auto-indexed "${data.published.title}" (${data.published.wordCount} words, real ${data.published.imageWidth}×${data.published.imageHeight} photo).`,
          articleUrl: data.articleUrl,
          imageCredit: data.imageCredit,
        });
        router.refresh();
      }
    } catch {
      setHourlyFeedback({
        ok: false,
        message: 'Network error while generating hourly trending report.',
      });
    } finally {
      setGeneratingHourly(false);
    }
  };

  const handleSelectTab = (tab: 'wire' | 'preferences' | 'dispatch') => {
    setDrawerTab(tab);
    setPrefError(null);
    setPrefMessage(null);
    setBroadcastError(null);
    setBroadcastSuccess(null);
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, closeDrawer]);

  const displayedAlerts = useMemo(() => {
    if (!subscription) return alerts;
    return filterAlertsByPreferences(
      alerts,
      subscription.categories,
      subscription.minSeverity
    );
  }, [alerts, subscription]);

  const toggleChannel = (channel: AlertChannel) => {
    setPrefError(null);
    setPrefMessage(null);
    updatePrefDraft((prev) => ({
      ...prev,
      channels: prev.channels.includes(channel)
        ? prev.channels.filter((c) => c !== channel)
        : [...prev.channels, channel],
    }));
  };

  const toggleCategory = (slug: CategorySlug) => {
    setPrefError(null);
    setPrefMessage(null);
    updatePrefDraft((prev) => ({
      ...prev,
      selectedCategories: prev.selectedCategories.includes(slug)
        ? prev.selectedCategories.filter((c) => c !== slug)
        : [...prev.selectedCategories, slug],
    }));
  };

  const handleEnablePush = async () => {
    const result = await requestPushPermission();
    if (result === 'granted' && !effectiveChannels.includes('push')) {
      updatePrefDraft((prev) => ({
        ...prev,
        channels: [...prev.channels, 'push'],
      }));
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefMessage(null);
    const check = validateAlertSubscriptionInput({
      channels: effectiveChannels,
      email: effectiveEmail,
      categories: effectiveCategories,
      minSeverity: effectiveMinSeverity,
    });

    if (!check.valid) {
      setPrefError(check.error ?? 'Please check your alert settings.');
      return;
    }

    setPrefError(null);
    setSavingPrefs(true);
    const res = await saveSubscription({
      channels: effectiveChannels,
      email: effectiveChannels.includes('email') ? effectiveEmail.trim() : undefined,
      categories: effectiveCategories,
      minSeverity: effectiveMinSeverity,
    });
    setSavingPrefs(false);

    if (!res.ok) {
      setPrefError(res.error ?? 'Failed to save preferences.');
      return;
    }

    setPrefMessage('Alert preferences saved and synced with the live breaking wire.');
  };

  const handleUnsubscribe = async () => {
    await removeSubscription();
    setPrefMessage('All alert subscriptions have been paused.');
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setBroadcastSuccess(null);
    const check = validateBroadcastAlertInput({
      title: broadcastTitle,
      summary: broadcastSummary,
      category: broadcastCategory,
      severity: broadcastSeverity,
      location: broadcastLocation,
    });

    if (!check.valid) {
      setBroadcastError(check.error ?? 'Please complete all required fields.');
      return;
    }

    setBroadcastError(null);
    setPublishing(true);
    const res = await publishBreakingAlert({
      title: broadcastTitle.trim(),
      summary: broadcastSummary.trim(),
      category: broadcastCategory,
      severity: broadcastSeverity,
      location: broadcastLocation.trim() || undefined,
    });
    setPublishing(false);

    if (!res.ok) {
      setBroadcastError(res.error ?? 'Could not broadcast breaking alert.');
      return;
    }

    setBroadcastTitle('');
    setBroadcastSummary('');
    setBroadcastLocation('');
    setBroadcastSuccess(
      `Broadcast sent over live SSE stream (${res.deliveredCount ?? 0} matched channel dispatches).`
    );
    setDrawerTab('wire');
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-center-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#111111]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F1522]"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Radio
                    className={`h-3.5 w-3.5 ${
                      streamStatus === 'connected' ? 'text-[#C8102E]' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {streamStatus === 'connected'
                      ? 'Live Wire Connected'
                      : 'Connecting to Live Wire...'}
                  </span>
                </div>
                <h2
                  id="alert-center-title"
                  className="mt-1 font-serif text-2xl font-semibold text-slate-950 dark:text-white"
                >
                  Breaking News Alerts
                </h2>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close breaking news alerts panel"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Segmented Tab Bar */}
            <div className="border-b border-slate-200 px-6 py-3 dark:border-slate-800">
              <div
                role="tablist"
                aria-label="Alert center views"
                className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === 'wire'}
                  onClick={() => handleSelectTab('wire')}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    drawerTab === 'wire'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live Wire</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === 'preferences'}
                  onClick={() => handleSelectTab('preferences')}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    drawerTab === 'preferences'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preferences</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === 'dispatch'}
                  onClick={() => handleSelectTab('dispatch')}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    drawerTab === 'dispatch'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dispatch Desk</span>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* TAB 1: LIVE WIRE */}
              {drawerTab === 'wire' && (
                <div>
                  <div className="flex items-center justify-between gap-3 border-b border-[#E5E2DC] pb-3 text-xs text-[#52525B]">
                    <span>
                      {subscription
                        ? `Filtered to ${subscription.categories.length} desk${
                            subscription.categories.length === 1 ? '' : 's'
                          } · ${SEVERITY_META[subscription.minSeverity].label}`
                        : 'Showing all verified breaking alerts'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('preferences')}
                      className="shrink-0 font-semibold text-[#B91C1C] hover:underline"
                    >
                      Customize
                    </button>
                  </div>

                  {broadcastSuccess && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[#D8D3C9] bg-white p-3.5 text-xs text-[#111111]">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                        aria-hidden="true"
                      />
                      <span>{broadcastSuccess}</span>
                    </div>
                  )}

                  {displayedAlerts.length === 0 ? (
                    <div className="mt-8 rounded-md border border-[#E5E2DC] bg-white p-6 text-center">
                      <p className="font-serif text-lg font-medium text-[#111111]">
                        No alerts match your current filters
                      </p>
                      <p className="mt-1.5 text-xs text-[#52525B]">
                        Lower your severity threshold or follow additional news desks to see more live dispatches.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('preferences')}
                        className="mt-4 min-h-[38px] rounded-md bg-[#111111] px-4 py-2 text-xs font-medium text-white hover:bg-[#B91C1C]"
                      >
                        Adjust alert preferences
                      </button>
                    </div>
                  ) : (
                  <ul
                      data-testid="live-alerts-list"
                      className="mt-4 divide-y divide-slate-200 dark:divide-slate-800"
                    >
                      {displayedAlerts.map((alert) => {
                        const isCritical = alert.severity === 'critical';
                        const isHigh = alert.severity === 'high';
                        return (
                          <li key={alert.id} className="py-4 first:pt-1">
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                              <span
                                className={`font-semibold ${
                                  isCritical
                                    ? 'text-[#C8102E] dark:text-[#F87171]'
                                    : isHigh
                                      ? 'text-slate-900 dark:text-white'
                                      : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {SEVERITY_META[alert.severity].shortLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{alert.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{alert.location}</span>
                              <span aria-hidden="true">·</span>
                              <time
                                dateTime={alert.publishedAt}
                                className="font-mono text-[11px] tabular-nums"
                              >
                                {formatShortTimeUtc(alert.publishedAt)}
                              </time>
                            </div>

                            <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-slate-950 dark:text-white">
                              {alert.articleSlug ? (
                                <Link
                                  href={`/article/${alert.articleSlug}`}
                                  onClick={closeDrawer}
                                  className="hover:text-[#C8102E] hover:underline dark:hover:text-[#F87171]"
                                >
                                  {alert.title}
                                </Link>
                              ) : (
                                alert.title
                              )}
                            </h3>

                            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                              {alert.summary}
                            </p>

                            {alert.articleSlug && (
                              <Link
                                href={`/article/${alert.articleSlug}`}
                                onClick={closeDrawer}
                                className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline dark:text-[#F87171]"
                              >
                                <span>Read full dispatch</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {/* Recent Server Delivery Receipts */}
                  {deliveries.length > 0 && (
                    <div className="mt-8 border-t border-[#D8D3C9] pt-5">
                      <h3 className="text-xs font-semibold tracking-wider text-[#111111]">
                        Recent Alert Deliveries
                      </h3>
                      <ul className="mt-3 space-y-2 text-xs text-[#52525B]">
                        {deliveries.slice(0, 4).map((del) => (
                          <li
                            key={del.id}
                            className="flex items-center justify-between gap-3 rounded border border-[#E5E2DC] bg-white px-3 py-2"
                          >
                            <span className="truncate">
                              <strong className="font-medium capitalize text-[#111111]">
                                {del.channel}
                              </strong>{' '}
                              → {del.target}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] text-[#15803D]">
                              {del.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ALERT PREFERENCES (PUSH + EMAIL + CATEGORIES + SEVERITY) */}
              {drawerTab === 'preferences' && (
                <form onSubmit={handleSavePreferences} noValidate className="space-y-6">
                  {/* Delivery Channels */}
                  <fieldset>
                    <legend className="text-xs font-semibold tracking-wider text-[#111111]">
                      1. Delivery Channels
                    </legend>
                    <div className="mt-3 space-y-3">
                      <div className="rounded-md border border-[#E5E2DC] bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <label className="flex cursor-pointer items-start gap-3">
                            <input
                              type="checkbox"
                              checked={effectiveChannels.includes('push')}
                              onChange={() => toggleChannel('push')}
                              className="mt-1 h-4 w-4 accent-[#B91C1C]"
                            />
                            <div>
                              <span className="flex items-center gap-1.5 text-sm font-semibold text-[#111111]">
                                <Smartphone className="h-4 w-4 text-[#52525B]" aria-hidden="true" />
                                Device Push Notifications
                              </span>
                              <span className="mt-0.5 block text-xs text-[#52525B]">
                                Instant native browser notifications via Service Worker when breaking stories publish.
                              </span>
                            </div>
                          </label>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2EFE9] pt-3 text-xs">
                          <span className="text-[#52525B]">
                            Browser permission:{' '}
                            <strong className="font-medium capitalize text-[#111111]">
                              {pushPermission}
                            </strong>
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {pushPermission !== 'granted' &&
                              pushPermission !== 'unsupported' && (
                                <button
                                  type="button"
                                  onClick={handleEnablePush}
                                  className="min-h-[34px] rounded border border-[#D8D3C9] bg-[#FAF9F6] px-3 py-1 font-medium text-[#111111] transition-colors hover:border-[#111111]"
                                >
                                  Authorize browser push
                                </button>
                              )}
                            <button
                              type="button"
                              onClick={() => void sendTestPushNotification()}
                              data-testid="test-breaking-push-btn"
                              className="min-h-[34px] rounded border border-[#D8D3C9] bg-white px-3 py-1 font-medium text-[#B91C1C] transition-colors hover:border-[#B91C1C]"
                            >
                              Send test push alert
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-md border border-[#E5E2DC] bg-white p-4">
                        <label className="flex cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            checked={effectiveChannels.includes('email')}
                            onChange={() => toggleChannel('email')}
                            className="mt-1 h-4 w-4 accent-[#B91C1C]"
                          />
                          <div className="flex-1">
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-[#111111]">
                              <Mail className="h-4 w-4 text-[#52525B]" aria-hidden="true" />
                              Email Breaking Alerts
                            </span>
                            <span className="mt-0.5 block text-xs text-[#52525B]">
                              Direct email dispatches matched to your desks and severity threshold.
                            </span>
                          </div>
                        </label>

                        {effectiveChannels.includes('email') && (
                          <div className="mt-3 pl-7">
                            <label
                              htmlFor="alert-email-input"
                              className="block text-xs font-medium text-[#111111]"
                            >
                              Alert email address
                            </label>
                            <input
                              id="alert-email-input"
                              type="email"
                              value={effectiveEmail}
                              onChange={(e) => {
                                const nextEmail = e.target.value;
                                updatePrefDraft((prev) => ({ ...prev, email: nextEmail }));
                                if (prefError) setPrefError(null);
                              }}
                              placeholder="alerts@example.com"
                              autoComplete="email"
                              className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#D8D3C9] bg-[#FAF9F6] px-3 py-2 text-sm text-[#111111] placeholder:text-[#71717A] focus:border-[#B91C1C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </fieldset>

                  {/* Category Customization */}
                  <fieldset>
                    <legend className="text-xs font-semibold tracking-wider text-[#111111]">
                      2. News Categories
                    </legend>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Choose which editorial desks trigger breaking alerts.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {CATEGORIES.map((cat) => {
                        const active = effectiveCategories.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleCategory(cat.slug)}
                            className={`flex min-h-[42px] items-center justify-between rounded-md border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#111111] bg-[#111111] text-white'
                                : 'border-[#D8D3C9] bg-white text-[#3F3F46] hover:border-[#111111]'
                            }`}
                          >
                            <span>{cat.name}</span>
                            {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {/* Severity Threshold */}
                  <fieldset>
                    <legend className="text-xs font-semibold tracking-wider text-[#111111]">
                      3. Alert Severity Threshold
                    </legend>
                    <div className="mt-3 space-y-2">
                      {SEVERITIES.map((sev) => {
                        const selected = effectiveMinSeverity === sev;
                        return (
                          <label
                            key={sev}
                            className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors ${
                              selected
                                ? 'border-[#B91C1C] bg-white'
                                : 'border-[#E5E2DC] bg-white/70 hover:border-[#D8D3C9]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="alert-severity"
                              value={sev}
                              checked={selected}
                              onChange={() =>
                                updatePrefDraft((prev) => ({
                                  ...prev,
                                  minSeverity: sev,
                                }))
                              }
                              className="mt-0.5 h-4 w-4 accent-[#B91C1C]"
                            />
                            <div>
                              <span className="block text-sm font-semibold text-[#111111]">
                                {SEVERITY_META[sev].label}
                              </span>
                              <span className="block text-xs text-[#52525B]">
                                {SEVERITY_META[sev].description}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {prefError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{prefError}</span>
                    </div>
                  )}

                  {prefMessage && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-md border border-[#15803D]/30 bg-[#F0FDF4] p-3 text-xs font-medium text-[#166534]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{prefMessage}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {subscription ? (
                      <button
                        type="button"
                        onClick={handleUnsubscribe}
                        className="min-h-[42px] px-3 py-2 text-xs font-medium text-[#52525B] hover:text-[#B91C1C]"
                      >
                        Pause & Unsubscribe
                      </button>
                    ) : (
                      <span />
                    )}

                    <button
                      type="submit"
                      disabled={savingPrefs}
                      className="min-h-[42px] shrink-0 whitespace-nowrap rounded-md bg-[#B91C1C] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
                    >
                      {savingPrefs ? 'Saving...' : 'Save alert preferences'}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: LIVE NEWSROOM DISPATCH DESK (HOURLY AUTO-PUBLISHER + SSE BROADCAST) */}
              {drawerTab === 'dispatch' && (
                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C8102E] dark:text-[#F87171]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hourly Google Trends Auto-Publisher</span>
                      </div>
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                        Every 1 hr
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      Every hour, Flash Newss pulls the top live trending topic from Google Trends (India &amp; Global), attaches a real verified photograph from Google Images press sources, drafts an 850+ word Discover-approved report, and auto-indexes it across Sitemap, News Sitemap, RSS, and Atom feeds.
                    </p>

                    {hourlyStatus?.lastPublishedAt && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          Last published:{' '}
                          <strong className="font-mono text-slate-800 dark:text-slate-200">
                            {formatShortTimeUtc(hourlyStatus.lastPublishedAt)}
                          </strong>
                        </span>
                        <span>·</span>
                        <span>
                          Next run:{' '}
                          <strong className="font-mono text-slate-800 dark:text-slate-200">
                            {formatShortTimeUtc(hourlyStatus.nextScheduledAt)}
                          </strong>
                        </span>
                      </div>
                    )}

                    {/* Live Google Trends Picker */}
                    <div className="mt-3.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
                          Live Google Trends Queue
                        </span>
                        {selectedTrendTopic && (
                          <button
                            type="button"
                            onClick={() => setSelectedTrendTopic('')}
                            className="text-[11px] font-medium text-[#C8102E] hover:underline"
                          >
                            Auto-pick #1
                          </button>
                        )}
                      </div>

                      {loadingTrends ? (
                        <div className="mt-2 space-y-1.5">
                          <div className="h-9 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
                          <div className="h-9 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
                        </div>
                      ) : liveTrends.length > 0 ? (
                        <div
                          data-testid="live-trends-picker"
                          className="mt-2 grid grid-cols-1 gap-1.5"
                        >
                          {liveTrends.map((item) => {
                            const active = selectedTrendTopic === item.topic;
                            return (
                              <button
                                key={`${item.region}-${item.topic}`}
                                type="button"
                                onClick={() =>
                                  setSelectedTrendTopic(active ? '' : item.topic)
                                }
                                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                                  active
                                    ? 'border-[#C8102E] bg-red-50/70 text-slate-950 dark:border-[#F87171] dark:bg-red-950/30 dark:text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-600'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-semibold capitalize">
                                    {item.topic}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                    {item.newsSource} · {item.headline}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {item.region} · {item.trafficLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      data-testid="publish-hourly-trend-btn"
                      onClick={handlePublishHourlyNow}
                      disabled={generatingHourly}
                      className="mt-3.5 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C8102E] disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-[#C8102E] dark:hover:text-white"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${generatingHourly ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {generatingHourly
                          ? 'Fetching Google Image & drafting report...'
                          : selectedTrendTopic
                            ? `Publish "${selectedTrendTopic}" Now`
                            : 'Publish Top Trending Report Now'}
                      </span>
                    </button>

                    {hourlyFeedback && (
                      <div
                        role={hourlyFeedback.ok ? 'status' : 'alert'}
                        className={`mt-3 rounded-lg border p-3 text-xs ${
                          hourlyFeedback.ok
                            ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#166534] dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                            : 'border-[#B91C1C]/30 bg-[#FEF2F2] text-[#B91C1C] dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                        }`}
                      >
                        <p className="font-medium">{hourlyFeedback.message}</p>
                        {hourlyFeedback.imageCredit && (
                          <p className="mt-1 text-[11px] opacity-85">
                            Image source: {hourlyFeedback.imageCredit}
                          </p>
                        )}
                        {hourlyFeedback.articleUrl && (
                          <Link
                            href={hourlyFeedback.articleUrl}
                            onClick={closeDrawer}
                            className="mt-1.5 inline-flex items-center gap-1 font-semibold underline"
                          >
                            <span>Open published report</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  <form onSubmit={handlePublishAlert} noValidate className="space-y-4 border-t border-[#E5E2DC] pt-5">
                    <p className="text-xs leading-relaxed text-[#52525B]">
                      Or send a manual breaking flash directly to the live server-sent stream. Connected readers matching your selected desk and severity receive the headline immediately.
                    </p>

                    <div>
                      <label
                        htmlFor="dispatch-headline"
                        className="block text-xs font-medium text-[#111111]"
                      >
                        Breaking headline
                      </label>
                      <input
                        id="dispatch-headline"
                        type="text"
                        value={broadcastTitle}
                        onChange={(e) => {
                          setBroadcastTitle(e.target.value);
                          if (broadcastError) setBroadcastError(null);
                        }}
                        placeholder="e.g., Pacific Subsea Cable Trunk Reaches Full Commercial Load"
                        className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#D8D3C9] bg-white px-3.5 py-2 text-sm text-[#111111] placeholder:text-[#71717A] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="dispatch-summary"
                        className="block text-xs font-medium text-[#111111]"
                      >
                        Dispatch summary
                      </label>
                      <textarea
                        id="dispatch-summary"
                        rows={3}
                        value={broadcastSummary}
                        onChange={(e) => {
                          setBroadcastSummary(e.target.value);
                          if (broadcastError) setBroadcastError(null);
                        }}
                        placeholder="Concise, verified summary of what happened and why it matters."
                        className="mt-1.5 w-full rounded-md border border-[#D8D3C9] bg-white px-3.5 py-2 text-sm text-[#111111] placeholder:text-[#71717A] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="dispatch-category"
                          className="block text-xs font-medium text-[#111111]"
                        >
                          News desk
                        </label>
                        <select
                          id="dispatch-category"
                          value={broadcastCategory}
                          onChange={(e) =>
                            setBroadcastCategory(e.target.value as CategorySlug)
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#B91C1C] focus:outline-none"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat.slug} value={cat.slug}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="dispatch-severity"
                          className="block text-xs font-medium text-[#111111]"
                        >
                          Severity level
                        </label>
                        <select
                          id="dispatch-severity"
                          value={broadcastSeverity}
                          onChange={(e) =>
                            setBroadcastSeverity(e.target.value as AlertSeverity)
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#D8D3C9] bg-white px-3 py-2 text-sm text-[#111111] focus:border-[#B91C1C] focus:outline-none"
                        >
                          <option value="critical">Critical — Breaking Flash</option>
                          <option value="high">High — Major Developing</option>
                          <option value="standard">Standard — Verified Update</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="dispatch-location"
                        className="block text-xs font-medium text-[#111111]"
                      >
                        Dateline location (optional)
                      </label>
                      <input
                        id="dispatch-location"
                        type="text"
                        value={broadcastLocation}
                        onChange={(e) => setBroadcastLocation(e.target.value)}
                        placeholder="e.g., Tokyo, Japan"
                        className="mt-1.5 min-h-[42px] w-full rounded-md border border-[#D8D3C9] bg-white px-3.5 py-2 text-sm text-[#111111] placeholder:text-[#71717A] focus:border-[#B91C1C] focus:outline-none"
                      />
                    </div>

                    {broadcastError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] p-3 text-xs font-medium text-[#B91C1C]"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{broadcastError}</span>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={publishing}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{publishing ? 'Broadcasting...' : 'Broadcast breaking alert'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
