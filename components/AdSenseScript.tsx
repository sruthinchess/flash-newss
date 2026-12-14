'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { readStoredConsentPreferences } from '@/components/CookieConsentNotice';

export const ADSENSE_CLIENT_ID = 'ca-pub-8935639481468155';
const ADSENSE_SCRIPT_SRC = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
export const ADSENSE_READY_EVENT = 'flashnewss:adsense-ready';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || '';

const AD_SUPPRESSED_PREFIXES = [
  '/privacy',
  '/terms',
  '/disclaimer',
  '/contact',
  '/cookie-policy',
  '/corrections-policy',
  '/ownership-funding',
  '/fact-checking-policy',
  '/editorial-policy',
  '/admin',
  '/studio',
];

export function isAdRestrictedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return AD_SUPPRESSED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

declare global {
  interface Window {
    __flashNewssAdSenseReady?: boolean;
    __flashNewssGaLoaded?: boolean;
    adsbygoogle?: Record<string, unknown>[] & {
      requestNonPersonalizedAds?: number;
    };
  }
}

function pageHasNoindexDirective(): boolean {
  if (typeof document === 'undefined') return false;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  return Boolean(meta?.content?.toLowerCase().includes('noindex'));
}

export function AdSenseScript() {
  const pathname = usePathname();

  useEffect(() => {
    const syncConsentState = () => {
      const prefs = readStoredConsentPreferences();
      const nonPersonalized = prefs?.advertising ? 0 : 1;
      const adQueue = (window.adsbygoogle = window.adsbygoogle || []);
      adQueue.requestNonPersonalizedAds = nonPersonalized;

      if (
        GA_MEASUREMENT_ID &&
        prefs?.analytics &&
        !window.__flashNewssGaLoaded &&
        !isAdRestrictedPath(pathname)
      ) {
        window.__flashNewssGaLoaded = true;
        const gaScript = document.createElement('script');
        gaScript.async = true;
        gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
          GA_MEASUREMENT_ID
        )}`;
        document.head.appendChild(gaScript);
        if (typeof window.gtag === 'function') {
          window.gtag('js', new Date());
          window.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
        }
      }
    };

    syncConsentState();
    window.addEventListener('flash-newss-consent-change', syncConsentState);

    if (isAdRestrictedPath(pathname) || pageHasNoindexDirective()) {
      return () => {
        window.removeEventListener('flash-newss-consent-change', syncConsentState);
      };
    }

    const notifyReady = () => {
      window.__flashNewssAdSenseReady = true;
      window.dispatchEvent(new Event(ADSENSE_READY_EVENT));
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    );

    if (existing) {
      if (window.__flashNewssAdSenseReady || Array.isArray(window.adsbygoogle)) {
        notifyReady();
        return () => {
          window.removeEventListener('flash-newss-consent-change', syncConsentState);
        };
      }
      existing.addEventListener('load', notifyReady, { once: true });
      const fallbackTimer = window.setInterval(() => {
        if (Array.isArray(window.adsbygoogle)) {
          window.clearInterval(fallbackTimer);
          notifyReady();
        }
      }, 400);
      return () => {
        existing.removeEventListener('load', notifyReady);
        window.clearInterval(fallbackTimer);
        window.removeEventListener('flash-newss-consent-change', syncConsentState);
      };
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = ADSENSE_SCRIPT_SRC;
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', notifyReady, { once: true });
    document.head.appendChild(script);

    return () => {
      script.removeEventListener('load', notifyReady);
      window.removeEventListener('flash-newss-consent-change', syncConsentState);
    };
  }, [pathname]);

  return null;
}
