'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Check, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';

export const CONSENT_STORAGE_KEY_V2 = 'flash_newss_ad_consent_v2';
const LEGACY_CONSENT_KEY = 'flash_newss_ad_consent_v1';
const CONSENT_EVENT = 'flash-newss-consent-change';
const REOPEN_CONSENT_EVENT = 'flash-newss-reopen-consent';

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  updatedAt: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: Record<string, unknown>[] & {
      requestNonPersonalizedAds?: number;
    };
  }
}

export function readStoredConsentPreferences(): ConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY_V2);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
      return {
        essential: true,
        analytics: Boolean(parsed.analytics),
        advertising: Boolean(parsed.advertising),
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
    const legacy = localStorage.getItem(LEGACY_CONSENT_KEY);
    if (legacy === 'accepted' || legacy === 'essential') {
      const granted = legacy === 'accepted';
      return {
        essential: true,
        analytics: granted,
        advertising: granted,
        updatedAt: new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function subscribeConsent(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CONSENT_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CONSENT_EVENT, callback);
  };
}

function getConsentSnapshot(): boolean {
  return readStoredConsentPreferences() === null;
}

function getServerSnapshot(): boolean {
  return false;
}

function applyAdConsentPreferences(prefs: ConsentPreferences) {
  try {
    const adGrant = prefs.advertising ? 'granted' : 'denied';
    const analyticsGrant = prefs.analytics ? 'granted' : 'denied';
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        ad_storage: adGrant,
        ad_user_data: adGrant,
        ad_personalization: adGrant,
        analytics_storage: analyticsGrant,
      });
    }
    const queue = (window.adsbygoogle = window.adsbygoogle || []);
    queue.requestNonPersonalizedAds = prefs.advertising ? 0 : 1;
  } catch {
    // Ignore Consent API errors
  }
}

export function triggerCookiePreferencesModal() {
  try {
    window.dispatchEvent(new Event(REOPEN_CONSENT_EVENT));
  } catch {
    // Ignore event dispatch errors
  }
}

export function ManageCookiesButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={triggerCookiePreferencesModal}
      className={
        className ||
        'inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
      }
    >
      <ShieldCheck className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
      <span>Manage Cookie &amp; Ad Preferences</span>
    </button>
  );
}

export function CookieConsentNotice() {
  const needsConsent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerSnapshot
  );
  const [readyToShow, setReadyToShow] = useState(false);
  const [manuallyOpened, setManuallyOpened] = useState(false);
  const [showGranular, setShowGranular] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [advertisingEnabled, setAdvertisingEnabled] = useState(false);

  useEffect(() => {
    const onReopen = () => {
      const existing = readStoredConsentPreferences();
      setAnalyticsEnabled(existing?.analytics ?? false);
      setAdvertisingEnabled(existing?.advertising ?? false);
      setShowGranular(true);
      setManuallyOpened(true);
      setReadyToShow(true);
    };
    window.addEventListener(REOPEN_CONSENT_EVENT, onReopen);
    return () => window.removeEventListener(REOPEN_CONSENT_EVENT, onReopen);
  }, []);

  useEffect(() => {
    if (!needsConsent) return;
    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      cleanup();
      setReadyToShow(true);
    };
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    const cleanup = () => {
      for (const evt of events) {
        window.removeEventListener(evt, reveal);
      }
      window.clearTimeout(timer);
    };
    for (const evt of events) {
      window.addEventListener(evt, reveal, { passive: true, once: true });
    }
    const timer = window.setTimeout(reveal, 1500);
    return cleanup;
  }, [needsConsent]);

  const savePreferences = useCallback(
    (analytics: boolean, advertising: boolean) => {
      const payload: ConsentPreferences = {
        essential: true,
        analytics,
        advertising,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(CONSENT_STORAGE_KEY_V2, JSON.stringify(payload));
        localStorage.setItem(
          LEGACY_CONSENT_KEY,
          advertising ? 'accepted' : 'essential'
        );
        applyAdConsentPreferences(payload);
        setManuallyOpened(false);
        setShowGranular(false);
        window.dispatchEvent(new Event(CONSENT_EVENT));
      } catch {
        setManuallyOpened(false);
      }
    },
    []
  );

  if ((!needsConsent && !manuallyOpened) || !readyToShow) return null;

  return (
    <aside
      data-testid="gdpr-consent-banner"
      aria-label="Cookie and advertising preferences"
      className="fixed bottom-3 left-3 right-3 z-40 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xl sm:bottom-5 sm:left-auto sm:right-5 sm:w-full sm:max-w-md sm:rounded-2xl sm:p-5 dark:border-slate-700 dark:bg-[#111827]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          <ShieldCheck className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
          <span>Privacy &amp; Cookie Consent</span>
        </div>
        <button
          type="button"
          onClick={() => savePreferences(false, false)}
          aria-label="Reject optional cookies and close"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        Flash Newss defaults optional cookies to denied under EEA/UK privacy standards. Choose whether
        to allow measurement analytics or personalized Google AdSense ads. Read our{' '}
        <Link href="/cookie-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
          Cookie Policy
        </Link>
        ,{' '}
        <Link href="/privacy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
          Privacy Policy
        </Link>
        , and{' '}
        <Link href="/disclaimer" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
          Ad Disclosure
        </Link>
        .
      </p>

      {showGranular && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-[#0B0F17]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Essential Storage</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Theme, bookmarks &amp; consent record (Always active)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
              <Check className="h-3 w-3" aria-hidden="true" />
              Active
            </span>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-slate-200 pt-2 dark:border-slate-800">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Analytics Storage</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Aggregate readership &amp; speed diagnostics
              </p>
            </div>
            <input
              type="checkbox"
              data-testid="consent-toggle-analytics"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#B91C1C]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-slate-200 pt-2 dark:border-slate-800">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">Advertising &amp; Personalization</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Google AdSense ad_storage, ad_user_data &amp; personalization
              </p>
            </div>
            <input
              type="checkbox"
              data-testid="consent-toggle-advertising"
              checked={advertisingEnabled}
              onChange={(e) => setAdvertisingEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#B91C1C]"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowGranular((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showGranular ? 'Hide Choices' : 'Manage Choices'}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="consent-essential-btn"
            onClick={() => savePreferences(false, false)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-500 hover:text-slate-950 dark:border-slate-600 dark:text-slate-200 dark:hover:border-slate-400"
          >
            Essential Only
          </button>
          {showGranular && (
            <button
              type="button"
              data-testid="consent-save-btn"
              onClick={() => savePreferences(analyticsEnabled, advertisingEnabled)}
              className="rounded-lg border border-[#B91C1C] bg-[#B91C1C]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#B91C1C] transition-colors hover:bg-[#B91C1C] hover:text-white dark:text-[#F87171]"
            >
              Save Preferences
            </button>
          )}
          <button
            type="button"
            data-testid="consent-accept-btn"
            onClick={() => savePreferences(true, true)}
            className="rounded-lg bg-slate-950 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950 dark:hover:bg-[#B91C1C] dark:hover:text-white"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
