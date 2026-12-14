'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Radio } from 'lucide-react';
import { formatShortTimeUtc } from '@/lib/discover';
import type { BreakingAlert } from '@/lib/types';

export function BreakingWireBar({
  initialAlerts = [],
}: {
  initialAlerts?: BreakingAlert[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo(() => {
    return initialAlerts.slice(0, 8);
  }, [initialAlerts]);

  if (items.length === 0) return null;

  const safeIndex = activeIndex % items.length;
  const activeAlert = items[safeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % items.length);
  };

  // Duplicate items for seamless horizontal marquee loop on desktop
  const tickerTrack = [...items, ...items];

  return (
    <section
      aria-label="Breaking news wire"
      data-testid="breaking-wire-bar"
      className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0F1522]"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-2.5 lg:px-8">
        {/* Red Breaking Indicator */}
        <Link
          href="/#latest"
          className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#B91C1C] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#991B1B] sm:gap-1.5 sm:px-2.5 sm:text-[11px]"
        >
          <Radio className="h-3 w-3" aria-hidden="true" />
          <span>Breaking</span>
        </Link>

        {/* Desktop Smooth Horizontal Marquee */}
        <div className="relative hidden min-w-0 flex-1 overflow-hidden md:block">
          <div className="animate-breaking-marquee flex w-max items-center gap-8">
            {tickerTrack.map((alert, idx) => {
              const isDuplicateCopy = idx >= items.length;
              return (
                <div
                  key={`${alert.id}-${idx}`}
                  aria-hidden={isDuplicateCopy ? 'true' : undefined}
                  className="flex items-center gap-2.5 whitespace-nowrap text-xs"
                >
                  <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {formatShortTimeUtc(alert.publishedAt)}
                  </span>
                  {isDuplicateCopy ? (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </span>
                  ) : alert.articleSlug ? (
                    <Link
                      href={`/article/${alert.articleSlug}`}
                      className="font-medium text-slate-900 transition-colors hover:text-[#B91C1C] dark:text-slate-100 dark:hover:text-[#F87171]"
                    >
                      {alert.title}
                    </Link>
                  ) : (
                    <Link
                      href="/#latest"
                      className="font-medium text-slate-900 transition-colors hover:text-[#B91C1C] dark:text-slate-100 dark:hover:text-[#F87171]"
                    >
                      {alert.title}
                    </Link>
                  )}
                  <span
                    aria-hidden="true"
                    className="text-slate-400 dark:text-slate-600"
                  >
                    •
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile / Compact Single-Line Stepped Headline */}
        <div className="min-w-0 flex-1 overflow-hidden text-xs md:hidden">
          {activeAlert.articleSlug ? (
            <Link
              href={`/article/${activeAlert.articleSlug}`}
              className="inline-flex min-h-[28px] max-w-full items-center truncate py-1 font-medium text-slate-900 hover:text-[#B91C1C] dark:text-slate-100 dark:hover:text-[#F87171]"
            >
              <span className="truncate">{activeAlert.title}</span>
            </Link>
          ) : (
            <Link
              href="/#latest"
              className="inline-flex min-h-[28px] max-w-full items-center truncate py-1 text-left font-medium text-slate-900 dark:text-slate-100"
            >
              <span className="truncate">{activeAlert.title}</span>
            </Link>
          )}
        </div>

        {/* Mobile Step Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:ml-1 sm:gap-1.5">
          <div className="flex items-center gap-0.5 md:hidden">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous breaking headline"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next breaking headline"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-200 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
