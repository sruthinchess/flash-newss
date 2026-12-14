'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  ADSENSE_CLIENT_ID,
  ADSENSE_READY_EVENT,
  isAdRestrictedPath,
} from '@/components/AdSenseScript';

interface AdSenseUnitProps {
  variant: 'in-article' | 'display';
  className?: string;
  suppressAds?: boolean;
}

const SLOT_MAP: Record<AdSenseUnitProps['variant'], string | undefined> = {
  'in-article': process.env.NEXT_PUBLIC_ADSENSE_IN_ARTICLE_SLOT,
  display: process.env.NEXT_PUBLIC_ADSENSE_DISPLAY_SLOT,
};

/**
 * Policy-compliant, zero-CLS responsive AdSense slot.
 * Renders an explicit manual unit when NEXT_PUBLIC_ADSENSE_*_SLOT env vars are configured
 * and the route passes content-quality and editorial eligibility checks.
 */
export function AdSenseUnit({
  variant,
  className = '',
  suppressAds = false,
}: AdSenseUnitProps) {
  const pathname = usePathname();
  const slotId = SLOT_MAP[variant]?.trim();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pushedRef = useRef(false);
  const [inView, setInView] = useState(false);

  const blocked = suppressAds || isAdRestrictedPath(pathname) || !slotId;

  useEffect(() => {
    if (blocked || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [blocked]);

  useEffect(() => {
    if (blocked || !inView || pushedRef.current) return;

    const pushAd = () => {
      if (pushedRef.current) return;
      if (!window.__flashNewssAdSenseReady && !Array.isArray(window.adsbygoogle)) {
        return;
      }
      pushedRef.current = true;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ignore duplicate push errors on rapid client navigation
      }
    };

    if (window.__flashNewssAdSenseReady || Array.isArray(window.adsbygoogle)) {
      pushAd();
      return;
    }

    window.addEventListener(ADSENSE_READY_EVENT, pushAd, { once: true });
    return () => window.removeEventListener(ADSENSE_READY_EVENT, pushAd);
  }, [blocked, inView]);

  if (blocked || !slotId) {
    return null;
  }

  return (
    <aside
      ref={containerRef}
      aria-label="Advertisement"
      className={`my-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-center dark:border-slate-800 dark:bg-[#0F1522] ${className}`}
    >
      <span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        Advertisement
      </span>
      <div className="min-h-[280px] w-full overflow-hidden">
        <ins
          className="adsbygoogle block"
          style={{ display: 'block', textAlign: 'center', minHeight: '280px' }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={slotId}
          data-ad-format={variant === 'in-article' ? 'fluid' : 'auto'}
          data-ad-layout={variant === 'in-article' ? 'in-article' : undefined}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
