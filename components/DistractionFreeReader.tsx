'use client';

import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Bookmark,
  MessageCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { buildArticleShareUrls, formatEditorialTimestamp } from '@/lib/discover';
import type { Article, CategorySlug } from '@/lib/types';
import { useReadingList } from './ReadingListProvider';
import { EditorialImage } from './EditorialImage';

type PaperTheme = 'crisp' | 'paper' | 'night';

export function ArticleHistoryTracker({
  slug,
  title,
  category,
}: {
  slug: string;
  title: string;
  category: CategorySlug;
}) {
  const { recordRead } = useReadingList();

  useEffect(() => {
    recordRead({ slug, title, category });
  }, [slug, title, category, recordRead]);

  return null;
}

export function DistractionFreeReader({
  article,
  authorName,
  categoryName,
  canonicalUrl,
}: {
  article: Article;
  authorName: string;
  categoryName: string;
  canonicalUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const [fontSize, setFontSize] = useState<number>(18);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('paper');
  const { isSaved, toggleSaved } = useReadingList();
  const saved = isSaved(article.slug);
  const shareUrls = buildArticleShareUrls(canonicalUrl, article.title);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const themeSurface =
    paperTheme === 'paper'
      ? 'bg-[#F8F5EE] text-[#1C1917]'
      : paperTheme === 'night'
        ? 'bg-[#0B0F17] text-slate-100'
        : 'bg-white text-slate-900';

  const barSurface =
    paperTheme === 'night'
      ? 'border-slate-800 bg-[#0F1522]/95 text-slate-200'
      : paperTheme === 'paper'
        ? 'border-[#E6DFD3] bg-[#F8F5EE]/95 text-[#1C1917]'
        : 'border-slate-200 bg-white/95 text-slate-900';

  const mutedText =
    paperTheme === 'night'
      ? 'text-slate-400'
      : paperTheme === 'paper'
        ? 'text-[#57534E]'
        : 'text-slate-600';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="focus-mode-toggle"
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <BookOpenCheck className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
        <span>Focus Mode</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Distraction-free reading mode"
          data-testid="distraction-free-overlay"
          className={`fixed inset-0 z-50 overflow-y-auto ${themeSurface}`}
        >
          {/* Minimal Distraction-Free Controls */}
          <div className={`sticky top-0 z-10 border-b backdrop-blur-sm ${barSurface}`}>
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B91C1C]">
                Distraction-Free Reader · {categoryName}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {/* Typography Size Controls */}
                <div className="inline-flex items-center rounded-lg border border-current/15 px-1">
                  <button
                    type="button"
                    aria-label="Decrease font size"
                    onClick={() => setFontSize((s) => Math.max(15, s - 2))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-black/5"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-1.5 font-mono text-xs tabular-nums">
                    {fontSize}px
                  </span>
                  <button
                    type="button"
                    aria-label="Increase font size"
                    onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                    className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-black/5"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Paper Contrast Themes */}
                <div
                  role="group"
                  aria-label="Reading theme"
                  className="inline-flex items-center gap-1 rounded-lg border border-current/15 p-0.5 text-[11px] font-semibold"
                >
                  {(['crisp', 'paper', 'night'] as PaperTheme[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={paperTheme === mode}
                      onClick={() => setPaperTheme(mode)}
                      className={`rounded-md px-2.5 py-1 capitalize ${
                        paperTheme === mode
                          ? 'bg-[#B91C1C] text-white'
                          : 'hover:bg-black/5'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => toggleSaved(article.slug)}
                  aria-pressed={saved}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-current/15 px-2.5 text-xs font-semibold"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
                  <span>{saved ? 'Saved' : 'Save'}</span>
                </button>

                <a
                  href={shareUrls.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-current/15 px-2.5 text-xs font-semibold"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  data-testid="exit-focus-mode-btn"
                  aria-label="Exit distraction-free reading"
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit</span>
                </button>
              </div>
            </div>
          </div>

          {/* Focused Reading Column */}
          <article className="mx-auto max-w-2xl px-5 py-10">
            <h1 className="font-serif text-3xl font-extrabold leading-tight sm:text-4xl">
              {article.title}
            </h1>
            <p className={`mt-4 text-lg leading-relaxed ${mutedText}`}>
              {article.deck}
            </p>
            <div className={`mt-4 flex flex-wrap items-center gap-2 border-y border-current/10 py-3 text-xs ${mutedText}`}>
              <span className="font-semibold">{authorName}</span>
              <span>·</span>
              <time dateTime={article.datePublished}>
                {formatEditorialTimestamp(article.datePublished)}
              </time>
              <span>·</span>
              <span>{article.readTimeMinutes} min read</span>
            </div>

            <figure className="mt-6 overflow-hidden rounded-xl border border-current/10">
              <EditorialImage
                src={article.image.url}
                alt={article.image.alt}
                sizes="(max-width: 768px) 94vw, 680px"
              />
              <figcaption className={`px-3 py-2 text-xs ${mutedText}`}>
                {article.image.caption}
              </figcaption>
            </figure>

            <div
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.78 }}
              className="mt-8 space-y-6"
            >
              {article.sections.map((section, idx) => (
                <section key={idx} className="space-y-4">
                  {section.heading && (
                    <h2 className="pt-2 font-serif text-2xl font-bold leading-snug">
                      {section.heading}
                    </h2>
                  )}
                  {section.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </section>
              ))}
            </div>
          </article>
        </div>
      )}
    </>
  );
}
