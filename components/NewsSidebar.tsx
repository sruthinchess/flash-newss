'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  FolderOpen,
  Hash,
  Mail,
} from 'lucide-react';
import type { ArticleCardSummary, CategoryInfo } from '@/lib/types';
import type { TagSummary } from '@/lib/taxonomy';

type SidebarArticleSummary = Pick<
  ArticleCardSummary,
  'slug' | 'title' | 'category' | 'trendingTopic' | 'readTimeMinutes'
>;

interface NewsSidebarProps {
  mostRead: SidebarArticleSummary[];
  trendingTags: TagSummary[];
  categories: (CategoryInfo & { count: number })[];
}

export function NewsSidebar({
  mostRead,
  trendingTags,
  categories,
}: NewsSidebarProps) {
  const [email, setEmail] = useState('');
  const [cadence, setCadence] = useState<'morning' | 'evening' | 'breaking-digest'>('morning');
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);
  const [previewHeadlines, setPreviewHeadlines] = useState<
    { slug: string; title: string; category: string }[]
  >([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setSubmitting(true);
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
      setSubscribedEmail(trimmed);
      setPreviewHeadlines([]);
      setEmail('');
      try {
        window.localStorage.setItem('flash_newss_newsletter_email_v1', trimmed);
      } catch {
        // ignore storage failure
      }
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          cadence,
          categories: categories.slice(0, 5).map((c) => c.slug),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        subscription?: { email: string };
        previewHeadlines?: { slug: string; title: string; category: string }[];
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not subscribe to the daily newsletter.');
        return;
      }
      setSubscribedEmail(data.subscription?.email ?? trimmed);
      setPreviewHeadlines(data.previewHeadlines ?? []);
      setEmail('');
      try {
        window.localStorage.setItem('flash_newss_newsletter_email_v1', trimmed);
      } catch {
        // ignore storage failure
      }
    } catch {
      setError('Network error while subscribing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside
      aria-label="Editorial sidebar"
      className="space-y-8"
    >
      {/* Most Read */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
            <Flame className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Most Read</span>
          </h2>
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
            Today
          </span>
        </div>

        <ol className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {mostRead.slice(0, 5).map((article, idx) => (
            <li key={article.slug} className="py-3.5 first:pt-0 last:pb-0">
              <Link
                href={`/article/${article.slug}`}
                className="group flex items-start gap-3"
              >
                <span
                  aria-hidden="true"
                  className="font-serif text-xl font-bold leading-none text-slate-600 transition-colors group-hover:text-[#B91C1C] dark:text-slate-300 dark:group-hover:text-[#F87171]"
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                    {article.trendingTopic ?? article.category}
                  </span>
                  <h3 className="mt-1 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-[#B91C1C] dark:text-slate-100 dark:group-hover:text-[#F87171]">
                    {article.title}
                  </h3>
                  <span className="mt-1 block text-[11px] text-slate-600 dark:text-slate-300">
                    {article.readTimeMinutes} min read
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Trending Topics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
            <Hash className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Trending Topics</span>
          </h2>
          <Link
            href="/topics"
            className="text-[11px] font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
          >
            Directory
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {trendingTags.slice(0, 12).map((tag) => (
            <Link
              key={tag.slug}
              href={`/tag/${tag.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-[#B91C1C] hover:bg-white hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#F87171] dark:hover:text-[#F87171]"
            >
              <span>{tag.name}</span>
              <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                {tag.count}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Categories */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
            <FolderOpen className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Popular Categories</span>
          </h2>
        </div>

        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {categories.slice(0, 8).map((cat) => (
            <li key={cat.slug}>
              <Link
                href={`/category/${cat.slug}`}
                className="group flex items-center justify-between py-2.5 text-sm font-medium text-slate-800 transition-colors hover:text-[#B91C1C] dark:text-slate-200 dark:hover:text-[#F87171]"
              >
                <span>{cat.name}</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span className="tabular-nums">{cat.count}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Daily Email Newsletter Subscription */}
      <section
        aria-labelledby="sidebar-newsletter-heading"
        className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white shadow-xs dark:border-slate-700 dark:bg-[#161F31]"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FCA5A5]">
          <Mail className="h-4 w-4" aria-hidden="true" />
          <span>Daily Email Newsletter</span>
        </div>
        <h2
          id="sidebar-newsletter-heading"
          className="mt-2 text-xl font-bold leading-snug text-white"
        >
          Essential reporting in your inbox
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
          Get curated daily briefings across Technology, AI, Business, India, and Sports.
        </p>

        {subscribedEmail ? (
          <div
            role="status"
            data-testid="newsletter-confirmation"
            className="mt-4 space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-950/60 p-3.5 text-xs text-emerald-200"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>
                Subscribed <strong>{subscribedEmail}</strong> ({cadence.replace('-', ' ')} edition).
              </span>
            </div>
            {previewHeadlines.length > 0 && (
              <div className="border-t border-emerald-500/30 pt-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Included in Today&apos;s Briefing:
                </p>
                <ul className="mt-1.5 space-y-1.5">
                  {previewHeadlines.map((item) => (
                    <li key={item.slug} className="truncate">
                      <Link
                        href={`/article/${item.slug}`}
                        className="text-slate-100 hover:underline"
                      >
                        • {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubscribe} noValidate className="mt-4 space-y-2.5">
            <div role="group" aria-label="Newsletter edition cadence" className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900 p-1 text-[11px]">
              {(
                [
                  { id: 'morning', label: 'Morning' },
                  { id: 'evening', label: 'Evening' },
                  { id: 'breaking-digest', label: 'Breaking' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCadence(opt.id)}
                  className={`rounded-md py-1.5 font-semibold transition-colors ${
                    cadence === opt.id
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <label htmlFor="sidebar-newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="sidebar-newsletter-email"
              data-testid="newsletter-email-input"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="you@domain.com"
              autoComplete="email"
              className="min-h-[42px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F87171] focus:outline-none focus:ring-2 focus:ring-[#C8102E]/40"
            />
            {error && (
              <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              data-testid="newsletter-submit"
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
            >
              {submitting ? 'Subscribing...' : 'Join Daily Newsletter'}
            </button>
          </form>
        )}
      </section>

      {/* Editorial Standards & E-E-A-T Trust Panel */}
      <section
        aria-label="Editorial standards"
        className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#0F1522]"
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
          Editorial Standards
        </span>
        <p className="mt-2 text-base font-bold text-slate-950 dark:text-white">
          100% Human-Written Reporting
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          Every article on Flash Newss is written, source-checked, and edited by named correspondents across our India and international desks.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/editorial-policy"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>Editorial Policy</span>
          </Link>
          <Link
            href="/authors"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>Meet the Writers</span>
          </Link>
        </div>
      </section>
    </aside>
  );
}
