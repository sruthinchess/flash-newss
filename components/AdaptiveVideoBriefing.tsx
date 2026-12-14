'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Film, Play, Wifi } from 'lucide-react';
import { selectAdaptiveVideoRendition } from '@/lib/taxonomy';
import type { ArticleVideoBriefing, VideoRendition } from '@/lib/types';

interface NavigatorWithConnection extends Navigator {
  connection?: {
    effectiveType?: 'slow-2g' | '2g' | '3g' | '4g';
    saveData?: boolean;
  };
}

export function AdaptiveVideoBriefing({
  briefing,
}: {
  briefing: ArticleVideoBriefing;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeRendition, setActiveRendition] = useState<VideoRendition | null>(
    briefing.renditions[0] ?? null
  );

  const pickBestRendition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const nav = navigator as NavigatorWithConnection;
    const testVideo = document.createElement('video');
    const supportsHls = Boolean(
      testVideo.canPlayType('application/vnd.apple.mpegurl')
    );
    const supportsWebm = Boolean(
      testVideo.canPlayType('video/webm; codecs="vp9, opus"') ||
        testVideo.canPlayType('video/webm')
    );

    const chosen = selectAdaptiveVideoRendition(
      briefing.renditions,
      briefing.hlsUrl,
      {
        viewportWidth: window.innerWidth,
        effectiveConnectionType: nav.connection?.effectiveType,
        saveData: nav.connection?.saveData,
        supportsHls,
        supportsWebm,
      }
    );
    if (chosen) {
      setActiveRendition(chosen);
    }
  }, [briefing]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => {
        setInView(true);
        pickBestRendition();
      }, 0);
      return () => window.clearTimeout(id);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          pickBestRendition();
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pickBestRendition]);

  return (
    <section
      ref={containerRef}
      aria-label={`Video briefing: ${briefing.title}`}
      className="my-8 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          <Film className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
          <span>Adaptive Video Briefing</span>
        </div>
        {activeRendition && (
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Wifi className="h-3 w-3" aria-hidden="true" />
            <span>{activeRendition.label}</span>
          </div>
        )}
      </div>

      <div className="relative aspect-[16/9] w-full bg-slate-950">
        {isPlaying && inView && activeRendition ? (
          <video
            controls
            autoPlay
            playsInline
            preload="metadata"
            poster={briefing.posterUrl}
            className="h-full w-full object-cover"
          >
            <source src={activeRendition.src} type={activeRendition.type} />
            {briefing.renditions.map((r) => (
              <source key={`${r.src}-${r.type}`} src={r.src} type={r.type} />
            ))}
          </video>
        ) : (
          <button
            type="button"
            onClick={() => {
              pickBestRendition();
              setIsPlaying(true);
            }}
            className="group relative flex h-full w-full items-center justify-center bg-slate-950 text-left"
            aria-label={`Play video briefing: ${briefing.title}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={briefing.posterUrl}
              alt={briefing.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[50%_20%] opacity-80 transition-opacity group-hover:opacity-70"
            />
            <span className="absolute flex h-14 w-14 items-center justify-center rounded-full bg-[#C8102E] text-white shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
        <p className="font-medium text-slate-900 dark:text-slate-100">
          {briefing.title}
        </p>
        {briefing.renditions.length > 1 && (
          <div className="flex items-center gap-1.5">
            {briefing.renditions.map((r) => {
              const selected = activeRendition?.src === r.src;
              return (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => setActiveRendition(r)}
                  className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                    selected
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
