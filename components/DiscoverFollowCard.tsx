'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, Rss, Sparkles } from 'lucide-react';

interface DiscoverFollowCardProps {
  articleCount: number;
  categoryName?: string;
  categorySlug?: string;
  compact?: boolean;
}

const FEED_URL = `${(
  process.env.NEXT_PUBLIC_APP_URL || 'https://flash-newss.sandya-designs.workers.dev'
).replace(/\/+$/, '')}/feed.xml`;

export function DiscoverFollowCard({
  articleCount,
  categoryName,
  categorySlug,
  compact = false,
}: DiscoverFollowCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyFeed = async () => {
    try {
      await navigator.clipboard.writeText(FEED_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (compact) {
    return (
      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#0F1522]">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#B91C1C] dark:text-[#F87171]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Follow Flash Newss</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Subscribe via RSS, Atom, or Chrome Follow to receive our latest verified dispatches as
            soon as they publish.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleCopyFeed}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>RSS URL Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                <span>Copy RSS Feed</span>
              </>
            )}
          </button>
          <Link
            href="/atom.xml"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950 dark:hover:bg-[#B91C1C] dark:hover:text-white"
          >
            <Rss className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Atom Feed</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="discover-follow-heading"
      className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 sm:p-6 dark:border-slate-800 dark:bg-[#0F1522]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#B91C1C] dark:text-[#F87171]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Direct Publisher Feeds</span>
          </span>
          <h2
            id="discover-follow-heading"
            className="mt-1 font-serif text-lg font-bold text-slate-950 sm:text-xl dark:text-white"
          >
            Stay Ahead With Verified {categoryName ? `${categoryName} ` : ''}Dispatches
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            Follow Flash Newss via Chrome Follow, RSS, or Atom feeds to receive breaking tech, AI,
            India, sports, and global reporting backed by primary citations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:justify-end">
          <button
            type="button"
            onClick={handleCopyFeed}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-slate-950 px-3.5 py-2 font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950 dark:hover:bg-[#B91C1C] dark:hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied RSS URL</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy RSS Feed</span>
              </>
            )}
          </button>
          <a
            href="/feed.xml"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <Rss className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>RSS XML</span>
          </a>
          {categorySlug && categoryName && (
            <Link
              href={`/category/${categorySlug}`}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <span>More {categoryName}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
