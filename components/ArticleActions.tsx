'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Link2,
  Linkedin,
  Mail,
  MessageCircle,
  Send,
  Share2,
} from 'lucide-react';
import { buildArticleShareUrls } from '@/lib/discover';
import { useReadingList } from './ReadingListProvider';

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setProgress(0);
        return;
      }
      const next = Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100));
      setProgress(next);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <div
      className="fixed left-0 top-0 z-50 h-[3px] w-full bg-transparent pointer-events-none"
      role="progressbar"
      aria-label="Article reading progress"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full bg-[#C8102E] transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function ArticleToolbar({
  slug,
  title,
  canonicalUrl,
}: {
  slug: string;
  title: string;
  canonicalUrl: string;
}) {
  const { isSaved, toggleSaved } = useReadingList();
  const [copied, setCopied] = useState(false);

  const saved = isSaved(slug);
  const shareUrls = buildArticleShareUrls(canonicalUrl, title);

  const handleCopyLink = async () => {
    const url =
      typeof window !== 'undefined' ? window.location.href : canonicalUrl;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback for restricted clipboard contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    const url =
      typeof window !== 'undefined' ? window.location.href : canonicalUrl;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: title,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy link
      }
    }
    await handleCopyLink();
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Article actions and social sharing"
      data-testid="article-share-toolbar"
    >
      <button
        type="button"
        onClick={handleNativeShare}
        data-testid="article-primary-share-btn"
        aria-label={`Share "${title}"`}
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B]"
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Share</span>
      </button>

      <a
        href={shareUrls.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share "${title}" on WhatsApp`}
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-400"
      >
        <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span>WhatsApp</span>
      </a>

      <a
        href={shareUrls.twitter}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share "${title}" on X (Twitter)`}
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-400"
      >
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>X / Twitter</span>
      </a>

      <a
        href={shareUrls.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share "${title}" on LinkedIn`}
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0A66C2] hover:text-[#0A66C2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
        <span>LinkedIn</span>
      </a>

      <a
        href={shareUrls.telegram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Share "${title}" on Telegram`}
        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-600 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      >
        <Send className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <span>Telegram</span>
      </a>

      <button
        type="button"
        onClick={handleCopyLink}
        aria-live="polite"
        data-testid="article-copy-link-btn"
        className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
          copied
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-400'
        }`}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Link copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Copy link</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => toggleSaved(slug)}
        aria-pressed={saved}
        className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
          saved
            ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-400'
        }`}
      >
        <Bookmark
          className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`}
          aria-hidden="true"
        />
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    </div>
  );
}

export function ArticleBottomShareBar({
  title,
  canonicalUrl,
}: {
  title: string;
  canonicalUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const shareUrls = buildArticleShareUrls(canonicalUrl, title);

  const handleCopy = async () => {
    const url =
      typeof window !== 'undefined' ? window.location.href : canonicalUrl;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    const url =
      typeof window !== 'undefined' ? window.location.href : canonicalUrl;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <section
      aria-label="Share this report"
      data-testid="article-bottom-share-bar"
      className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 dark:border-slate-800 dark:bg-[#111827]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
            Share This Report
          </span>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Send this verified dispatch to colleagues or share across social feeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share Story</span>
          </button>

          <a
            href={shareUrls.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <a
            href={shareUrls.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>X / Twitter</span>
          </a>

          <a
            href={shareUrls.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0A66C2] hover:text-[#0A66C2] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>LinkedIn</span>
          </a>

          <a
            href={shareUrls.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>Facebook</span>
          </a>

          <a
            href={shareUrls.telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-600 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Send className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>Telegram</span>
          </a>

          <a
            href={shareUrls.reddit}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-orange-600 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>Reddit</span>
          </a>

          <a
            href={shareUrls.email}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              copied
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

export function ArticleCardShareButton({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const canonicalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/article/${slug}`
      : `https://flash-newss.sandya-designs.workers.dev/article/${slug}`;
  const shareUrls = buildArticleShareUrls(canonicalUrl, title);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
    } catch {
      // Fallback
    }
    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
      setOpen(false);
    }, 1400);
  };

  const handleToggleOrShare = async () => {
    setOpen((prev) => !prev);
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={handleToggleOrShare}
        data-testid="card-share-button"
        aria-label={`Share ${title}`}
        aria-expanded={open}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#B91C1C] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F87171]"
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        ) : (
          <Share2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`Share options for ${title}`}
          className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-slate-200 bg-white p-1.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <a
            href={shareUrls.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={shareUrls.twitter}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>X / Twitter</span>
          </a>
          <a
            href={shareUrls.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Linkedin className="h-3.5 w-3.5 text-[#0A66C2]" aria-hidden="true" />
            <span>LinkedIn</span>
          </a>
          <a
            href={shareUrls.telegram}
            target="_blank"
            rel="noopener noreferrer"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Send className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            <span>Telegram</span>
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={handleCopy}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span className="text-emerald-700 dark:text-emerald-400">Link Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
