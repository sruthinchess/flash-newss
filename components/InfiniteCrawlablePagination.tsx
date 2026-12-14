'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Clock, Loader2 } from 'lucide-react';
import { formatEditorialDate } from '@/lib/discover';
import { resolveArticleSubcategory } from '@/lib/taxonomy';
import type { ArticleCardSummary, CategorySlug } from '@/lib/types';
import { EditorialImage } from './EditorialImage';
import { ArticleCardShareButton } from './ArticleActions';

interface InfiniteCrawlablePaginationProps {
  categorySlug: CategorySlug | 'all';
  categoryName: string;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalArticles: number;
  initialOffsetEnd: number;
  authorsBySlug: Record<string, string>;
  basePath: string;
}

export function InfiniteCrawlablePagination({
  categorySlug,
  categoryName,
  currentPage,
  totalPages,
  pageSize,
  totalArticles,
  initialOffsetEnd,
  authorsBySlug,
  basePath,
}: InfiniteCrawlablePaginationProps) {
  const [appendedArticles, setAppendedArticles] = useState<ArticleCardSummary[]>([]);
  const [nextOffset, setNextOffset] = useState(initialOffsetEnd);
  const [loadedPage, setLoadedPage] = useState(currentPage);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  const hasMore = nextOffset < totalArticles && loadedPage < totalPages;

  const loadNextPage = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const url = `/api/articles?mode=summaries&category=${encodeURIComponent(
        categorySlug
      )}&offset=${nextOffset}&limit=${pageSize}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = (await res.json()) as {
        items?: ArticleCardSummary[];
        offset?: number;
        total?: number;
      };
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const isStaticFullCatalog =
        rawItems.length > pageSize || (data.offset === 0 && nextOffset > 0 && rawItems.length >= nextOffset);
      const filtered = isStaticFullCatalog
        ? (categorySlug && categorySlug !== 'all'
            ? rawItems.filter((item) => item.category === categorySlug)
            : rawItems
          ).slice(nextOffset, nextOffset + pageSize)
        : rawItems;
      const items = filtered;
      if (items.length > 0) {
        setAppendedArticles((prev) => {
          const seen = new Set(prev.map((a) => a.slug));
          return [...prev, ...items.filter((i) => !seen.has(i.slug))];
        });
        setNextOffset((prev) => prev + items.length);
        const nextPageNum = loadedPage + 1;
        setLoadedPage(nextPageNum);
        if (typeof window !== 'undefined' && window.history?.replaceState) {
          const targetUrl =
            nextPageNum > 1 ? `${basePath}?page=${nextPageNum}` : basePath;
          window.history.replaceState(null, '', targetUrl);
        }
      } else {
        setNextOffset(totalArticles);
      }
    } catch {
      // keep crawlable pagination fallback usable
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, [hasMore, categorySlug, nextOffset, pageSize, loadedPage, basePath, totalArticles]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void loadNextPage();
        }
      },
      { rootMargin: '320px 0px', threshold: 0.01 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadNextPage]);

  return (
    <div className="mt-6">
      {appendedArticles.length > 0 && (
        <div
          data-testid="infinite-appended-grid"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {appendedArticles.map((article) => {
            const sub = resolveArticleSubcategory(article);
            const authorName = authorsBySlug[article.authorSlug] ?? 'Flash Newss Desk';
            return (
              <article
                key={article.slug}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
              >
                <Link
                  href={`/article/${article.slug}`}
                  tabIndex={-1}
                  className="block overflow-hidden"
                >
                  <EditorialImage
                    src={article.image.url}
                    alt={article.image.alt}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <Link
                      href={`/category/${article.category}/${sub.slug}`}
                      className="text-[#B91C1C] hover:underline dark:text-[#F87171]"
                    >
                      {sub.name}
                    </Link>
                    <ArticleCardShareButton slug={article.slug} title={article.title} />
                  </div>
                  <h2 className="mt-1.5 text-lg font-extrabold leading-snug text-slate-950 transition-colors group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                    <Link href={`/article/${article.slug}`}>{article.title}</Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {article.deck}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>{authorName}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatEditorialDate(article.datePublished)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <div ref={sentinelRef} className="h-2 w-full" aria-hidden="true" />
          <button
            type="button"
            onClick={() => void loadNextPage()}
            disabled={loading}
            data-testid="category-infinite-load-more"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Loading Page {loadedPage + 1} of {categoryName}...</span>
              </>
            ) : (
              <span>
                Load More {categoryName} (Page {loadedPage + 1} of {totalPages})
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
