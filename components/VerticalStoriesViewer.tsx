'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Link2,
  MessageCircle,
} from 'lucide-react';
import {
  buildArticleShareUrls,
  formatEditorialDate,
} from '@/lib/discover';
import type { CategorySlug } from '@/lib/types';
import { EditorialImage } from './EditorialImage';
import { useReadingList } from './ReadingListProvider';

export interface VerticalStoryItem {
  slug: string;
  title: string;
  deck: string;
  category: CategorySlug;
  categoryName: string;
  location: string;
  datePublished: string;
  readTimeMinutes: number;
  imageUrl: string;
  imageAlt: string;
  takeaways: string[];
}

export function VerticalStoriesViewer({
  stories,
  initialStartSlug,
  siteUrl = 'https://flash-newss.sandya-designs.workers.dev',
}: {
  stories: VerticalStoryItem[];
  initialStartSlug?: string;
  siteUrl?: string;
}) {
  const initialIndex = initialStartSlug
    ? Math.max(0, stories.findIndex((s) => s.slug === initialStartSlug))
    : 0;

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const { isSaved, toggleSaved, recordRead } = useReadingList();

  const currentStory = stories[activeIndex] ?? stories[0];

  useEffect(() => {
    if (!currentStory) return;
    recordRead({
      slug: currentStory.slug,
      title: currentStory.title,
      category: currentStory.category,
    });
  }, [currentStory, recordRead]);

  const goNext = useCallback(() => {
    setActiveIndex((idx) => (idx < stories.length - 1 ? idx + 1 : 0));
  }, [stories.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((idx) => (idx > 0 ? idx - 1 : stories.length - 1));
  }, [stories.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev]);

  if (!currentStory) return null;

  const canonicalUrl = `${siteUrl.replace(/\/+$/, '')}/article/${currentStory.slug}`;
  const shareUrls = buildArticleShareUrls(canonicalUrl, currentStory.title);
  const saved = isSaved(currentStory.slug);

  const handleCopy = async () => {
    const shareTarget =
      typeof window !== 'undefined'
        ? `${window.location.origin}/article/${currentStory.slug}`
        : canonicalUrl;
    try {
      await navigator.clipboard.writeText(shareTarget);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedSlug(currentStory.slug);
    window.setTimeout(() => setCopiedSlug(null), 1800);
  };

  return (
    <div
      data-testid="vertical-stories-viewer"
      className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-12"
    >
      {/* Left: 9:16 Vertical Story Frame */}
      <div className="flex flex-col items-center lg:col-span-6">
        <div className="relative flex w-full max-w-[500px] items-center justify-center">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous story"
            data-testid="story-prev-btn"
            className="mr-3 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-800 shadow-xs transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <article
            data-testid="active-vertical-story-card"
            className="relative aspect-[9/16] w-full max-w-[372px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 text-white shadow-xl dark:border-slate-700"
          >
            {/* Background Editorial Photo */}
            <div className="absolute inset-0">
              <EditorialImage
                src={currentStory.imageUrl}
                alt={currentStory.imageAlt}
                priority
                aspectClass="h-full w-full"
                sizes="372px"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/40" />
            </div>

            {/* Non-overlapping Top + Bottom Layout */}
            <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
              {/* Top Progress Bars & Category Pill */}
              <div>
                <div className="flex items-center gap-1">
                  {stories.map((s, idx) => (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Jump to story ${idx + 1}: ${s.title}`}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                    >
                      <span
                        className={`block h-full rounded-full transition-all ${
                          idx <= activeIndex ? 'bg-white' : 'bg-transparent'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300 backdrop-blur-xs">
                  <span>{currentStory.categoryName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentStory.location}</span>
                </div>
              </div>

              {/* Bottom Content Overlay */}
              <div>
                <h1 className="line-clamp-3 font-serif text-lg font-extrabold leading-snug text-white sm:text-xl">
                  {currentStory.title}
                </h1>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-200">
                  {currentStory.deck}
                </p>

                {currentStory.takeaways.length > 0 && (
                  <ul className="mt-2.5 space-y-1 border-t border-white/15 pt-2.5 text-[11px] text-slate-100">
                    {currentStory.takeaways.slice(0, 2).map((point, idx) => (
                      <li key={idx} className="line-clamp-1 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F87171]" />
                        <span className="truncate">{point}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSaved(currentStory.slug)}
                    aria-pressed={saved}
                    aria-label={saved ? 'Remove from saved' : 'Save story'}
                    className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                      saved
                        ? 'border-white bg-white text-slate-950'
                        : 'border-white/30 bg-black/40 text-white hover:bg-white/15'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                    <span>{saved ? 'Saved' : 'Save'}</span>
                  </button>

                  <a
                    href={shareUrls.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="story-whatsapp-share"
                    aria-label={`Share ${currentStory.title} on WhatsApp`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/30 bg-black/40 px-2.5 text-xs font-semibold text-white hover:border-emerald-400 hover:bg-emerald-950/60"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy story link"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-black/40 text-white hover:bg-white/15"
                  >
                    {copiedSlug === currentStory.slug ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <Link
                  href={`/article/${currentStory.slug}`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#B91C1C] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B]"
                >
                  <span>Full Report</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              </div>
            </div>
          </article>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next story"
            data-testid="story-next-btn"
            className="ml-3 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-800 shadow-xs transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] sm:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile Story Controls */}
        <div className="mt-4 flex items-center gap-3 sm:hidden">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex h-10 items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>
          <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
            {activeIndex + 1} / {stories.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-slate-950 px-4 text-xs font-semibold text-white dark:bg-white dark:text-slate-950"
          >
            <span>Next Story</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Right: Story Queue Playlist */}
      <div className="lg:col-span-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                Swipe &amp; Arrow Navigation
              </span>
              <h2 className="mt-0.5 font-serif text-xl font-bold text-slate-950 dark:text-white">
                Today&apos;s Vertical Briefings ({stories.length})
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
              {activeIndex + 1} / {stories.length}
            </span>
          </div>

          <ul className="mt-4 max-h-[540px] divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-slate-800">
            {stories.map((story, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <li key={story.slug} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`flex w-full items-start gap-3 rounded-xl p-2 text-left transition-colors ${
                      isCurrent
                        ? 'bg-red-50/80 dark:bg-red-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span className="mt-0.5 font-mono text-xs font-bold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {story.categoryName} · {formatEditorialDate(story.datePublished)}
                      </span>
                      <p className="mt-0.5 line-clamp-2 font-serif text-sm font-bold leading-snug text-slate-950 dark:text-white">
                        {story.title}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {story.readTimeMinutes} min read
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
