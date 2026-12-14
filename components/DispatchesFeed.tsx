'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  Clock,
  History,
  Layers,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  filterAndSearchArticles,
  formatEditorialDate,
} from '@/lib/discover';
import { scorePersonalizedArticles } from '@/lib/personalization';
import {
  getSubcategoriesByCategory,
  resolveArticleSubcategory,
} from '@/lib/taxonomy';
import type {
  ArticleCardSummary,
  AuthorSummary,
  CategoryInfo,
  CategorySlug,
  SubcategorySlug,
} from '@/lib/types';
import { EditorialImage } from './EditorialImage';
import { ArticleCardShareButton } from './ArticleActions';
import { useReadingList } from './ReadingListProvider';

type FeedFilterMode =
  | CategorySlug
  | 'all'
  | 'for-you'
  | 'trending'
  | 'saved'
  | 'history';

interface DispatchesFeedProps {
  articles: ArticleCardSummary[];
  totalCount?: number;
  authors: AuthorSummary[];
  categories: CategoryInfo[];
  initialCategory?: FeedFilterMode;
  pageSize?: number;
  excludeSlugs?: string[];
}

export function DispatchesFeed({
  articles,
  totalCount,
  authors,
  categories,
  initialCategory = 'all',
  pageSize = 6,
  excludeSlugs = [],
}: DispatchesFeedProps) {
  const {
    savedSlugs,
    isSaved,
    toggleSaved,
    followedCategories,
    isCategoryFollowed,
    toggleFollowCategory,
    readingHistory,
    removeHistoryItem,
    clearHistory,
  } = useReadingList();
  const [catalogArticles, setCatalogArticles] = useState<ArticleCardSummary[]>(articles);
  const [fullCatalogLoaded, setFullCatalogLoaded] = useState(
    totalCount === undefined || articles.length >= totalCount
  );
  const fullCatalogLoadedRef = useRef(
    totalCount === undefined || articles.length >= totalCount
  );
  const fetchingCatalogRef = useRef(false);

  const [selectedCategory, setSelectedCategory] =
    useState<FeedFilterMode>(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState<
    SubcategorySlug | 'all'
  >('all');
  const [showFollowPanel, setShowFollowPanel] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [loadingMore, setLoadingMore] = useState(false);

  const ensureFullCatalog = useCallback(async () => {
    if (fullCatalogLoadedRef.current || fetchingCatalogRef.current) return;
    fetchingCatalogRef.current = true;
    try {
      const res = await fetch('/api/articles?mode=summaries&all=1');
      if (!res.ok) return;
      const data = (await res.json()) as { items?: ArticleCardSummary[] };
      if (Array.isArray(data.items) && data.items.length > 0) {
        const excludeSet = new Set(excludeSlugs);
        setCatalogArticles(data.items.filter((item) => !excludeSet.has(item.slug)));
        fullCatalogLoadedRef.current = true;
        setFullCatalogLoaded(true);
      }
    } catch {
      // Retain initial slice cleanly on offline fallback
    } finally {
      fetchingCatalogRef.current = false;
    }
  }, [excludeSlugs]);

  const authorsBySlug = useMemo(
    () => Object.fromEntries(authors.map((a) => [a.slug, a])),
    [authors]
  );

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.slug, c])),
    [categories]
  );

  const activeSubcategories = useMemo(() => {
    if (
      selectedCategory === 'all' ||
      selectedCategory === 'for-you' ||
      selectedCategory === 'trending' ||
      selectedCategory === 'saved' ||
      selectedCategory === 'history'
    ) {
      return [];
    }
    return getSubcategoriesByCategory(selectedCategory);
  }, [selectedCategory]);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'history') {
      const bySlug = new Map(catalogArticles.map((a) => [a.slug, a]));
      const fromHistory = readingHistory
        .map((entry) => bySlug.get(entry.slug))
        .filter((item): item is ArticleCardSummary => Boolean(item));
      return query.trim()
        ? filterAndSearchArticles(fromHistory, {
            category: 'all',
            query,
            authorsBySlug,
          })
        : fromHistory;
    }

    if (selectedCategory === 'for-you') {
      const searched = filterAndSearchArticles(catalogArticles, {
        category: 'all',
        query,
        authorsBySlug,
      });
      return scorePersonalizedArticles(
        searched,
        followedCategories,
        readingHistory,
        savedSlugs
      );
    }

    return filterAndSearchArticles(catalogArticles, {
      category: selectedCategory,
      subcategory: selectedSubcategory,
      query,
      savedSlugs,
      authorsBySlug,
    });
  }, [
    catalogArticles,
    selectedCategory,
    selectedSubcategory,
    query,
    savedSlugs,
    authorsBySlug,
    followedCategories,
    readingHistory,
  ]);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const loadingRef = useRef(false);

  const visibleArticles = filteredArticles.slice(0, visibleCount);
  const knownTotal =
    selectedCategory === 'all' &&
    selectedSubcategory === 'all' &&
    !query.trim() &&
    typeof totalCount === 'number'
      ? Math.max(filteredArticles.length, totalCount)
      : filteredArticles.length;
  const hasMore =
    visibleArticles.length < filteredArticles.length ||
    (!fullCatalogLoaded && visibleArticles.length < knownTotal);
  const remainingCount = Math.max(0, knownTotal - visibleArticles.length);

  const handleSelectCategory = (cat: FeedFilterMode) => {
    void ensureFullCatalog();
    setSelectedCategory(cat);
    setSelectedSubcategory('all');
    setVisibleCount(pageSize);
    if (cat === 'for-you') {
      setShowFollowPanel(true);
    }
  };

  const handleLoadMore = useCallback(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoadingMore(true);
    const finish = () => {
      setVisibleCount((prev) => prev + pageSize);
      setLoadingMore(false);
      loadingRef.current = false;
      timerRef.current = null;
    };

    if (!fullCatalogLoadedRef.current && visibleCount + pageSize > catalogArticles.length) {
      void ensureFullCatalog().finally(() => {
        timerRef.current = window.setTimeout(finish, 80);
      });
    } else {
      timerRef.current = window.setTimeout(finish, 80);
    }
  }, [pageSize, visibleCount, catalogArticles.length, ensureFullCatalog]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          handleLoadMore();
        }
      },
      { rootMargin: '360px 0px', threshold: 0.01 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, visibleArticles.length, handleLoadMore]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubcategory('all');
    setQuery('');
    setVisibleCount(pageSize);
  };

  return (
    <section id="latest" aria-labelledby="latest-news-heading" className="scroll-mt-24">
      {/* Header & Local Filter Input */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            Latest Coverage
          </span>
          <h2
            id="latest-news-heading"
            className="mt-1 font-serif text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white"
          >
            Latest News
          </h2>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              void ensureFullCatalog();
              setQuery(e.target.value);
              setVisibleCount(pageSize);
            }}
            placeholder="Filter headlines, topics, cities..."
            aria-label="Filter latest news"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:border-[#B91C1C] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-950"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        role="group"
        aria-label="Filter stories by section"
        className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          onClick={() => handleSelectCategory('all')}
          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'all'
              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          All Stories
        </button>

        <button
          type="button"
          aria-pressed={selectedCategory === 'for-you'}
          onClick={() => handleSelectCategory('for-you')}
          data-testid="feed-tab-for-you"
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'for-you'
              ? 'bg-[#B91C1C] text-white'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          <span>For You{followedCategories.length > 0 ? ` (${followedCategories.length})` : ''}</span>
        </button>

        <button
          type="button"
          aria-pressed={selectedCategory === 'trending'}
          onClick={() => handleSelectCategory('trending')}
          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'trending'
              ? 'bg-[#B91C1C] text-white'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          Trending
        </button>

        {categories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            aria-pressed={selectedCategory === cat.slug}
            onClick={() => handleSelectCategory(cat.slug)}
            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === cat.slug
                ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {cat.name}
          </button>
        ))}

        <button
          type="button"
          aria-pressed={selectedCategory === 'saved'}
          onClick={() => handleSelectCategory('saved')}
          data-testid="feed-tab-saved"
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'saved'
              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Bookmark className="h-3 w-3" aria-hidden="true" />
          <span>Saved ({savedSlugs.length})</span>
        </button>

        <button
          type="button"
          aria-pressed={selectedCategory === 'history'}
          onClick={() => handleSelectCategory('history')}
          data-testid="feed-tab-history"
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === 'history'
              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
              : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <History className="h-3 w-3" aria-hidden="true" />
          <span>History ({readingHistory.length})</span>
        </button>

        <button
          type="button"
          aria-expanded={showFollowPanel}
          onClick={() => setShowFollowPanel((v) => !v)}
          data-testid="toggle-follow-topics"
          className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            showFollowPanel
              ? 'border-[#B91C1C] bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#F87171] dark:text-[#F87171]'
              : 'border-slate-300 bg-white text-slate-800 hover:border-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
          }`}
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          <span>Follow Topics</span>
        </button>
      </div>

      {/* Follow Favourite Categories Picker */}
      {showFollowPanel && (
        <div
          data-testid="follow-topics-panel"
          className="mt-3 rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Follow Favourite Categories
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Select topics to rank your personalized &ldquo;For You&rdquo; news feed alongside your reading history.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFollowPanel(false)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:border-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Done
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const followed = isCategoryFollowed(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={followed}
                  data-testid={`follow-chip-${cat.slug}`}
                  onClick={() => toggleFollowCategory(cat.slug)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    followed
                      ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-[#B91C1C] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                  }`}
                >
                  {followed ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Reading History Toolbar */}
      {selectedCategory === 'history' && readingHistory.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Recently read stories ({readingHistory.length} saved locally on this browser)
          </span>
          <button
            type="button"
            onClick={clearHistory}
            data-testid="clear-reading-history"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-rose-700 transition-colors hover:border-rose-500 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Clear History</span>
          </button>
        </div>
      )}

      {/* Secondary Category Filter Strip */}
      {activeSubcategories.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <Layers className="h-3 w-3" aria-hidden="true" />
            <span>Sub-desk:</span>
          </span>
          <button
            type="button"
            onClick={() => setSelectedSubcategory('all')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedSubcategory === 'all'
                ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All
          </button>
          {activeSubcategories.map((sub) => (
            <button
              key={sub.slug}
              type="button"
              onClick={() => setSelectedSubcategory(sub.slug)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedSubcategory === sub.slug
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Results Grid (3-Column Responsive Desktop Layout) */}
      {filteredArticles.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center dark:border-slate-800 dark:bg-[#111827]">
          <SlidersHorizontal
            className="mx-auto h-7 w-7 text-slate-400"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-xl font-bold text-slate-950 dark:text-white">
            {selectedCategory === 'history'
              ? 'Your reading history is empty'
              : 'No matching stories found'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {selectedCategory === 'saved'
              ? 'You have not bookmarked any stories yet. Tap the bookmark icon on any card to save it for later reading.'
              : selectedCategory === 'history'
                ? 'Articles and Visual Stories you open are recorded here automatically so you can revisit them anytime.'
                : 'Try clearing your search terms or switching to another editorial desk.'}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950"
          >
            View all latest stories
          </button>
        </div>
      ) : (
        <>
          <div
            data-testid="latest-news-grid"
            className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
          >
            {visibleArticles.map((article) => {
              const author = authorsBySlug[article.authorSlug];
              const catInfo = categoryMap[article.category];
              const subInfo = resolveArticleSubcategory(article);
              const saved = isSaved(article.slug);

              return (
                <article
                  key={article.slug}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
                >
                  <Link
                    href={`/article/${article.slug}`}
                    tabIndex={-1}
                    className="block overflow-hidden"
                  >
                    <EditorialImage
                      src={article.image.url}
                      alt={article.image.alt}
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex min-w-0 items-center gap-1.5 truncate">
                        <Link
                          href={`/category/${article.category}`}
                          className="inline-flex min-h-[26px] items-center py-1 font-bold uppercase tracking-wider text-[#B91C1C] hover:underline dark:text-[#F87171]"
                        >
                          {catInfo?.name ?? article.category}
                        </Link>
                        <span
                          aria-hidden="true"
                          className="text-slate-400 dark:text-slate-500"
                        >
                          ·
                        </span>
                        <Link
                          href={`/category/${article.category}/${subInfo.slug}`}
                          className="inline-flex min-h-[26px] items-center truncate py-1 font-medium text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                        >
                          {subInfo.name}
                        </Link>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {selectedCategory === 'history' && (
                          <button
                            type="button"
                            onClick={() => removeHistoryItem(article.slug)}
                            aria-label={`Remove ${article.title} from reading history`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <ArticleCardShareButton
                          slug={article.slug}
                          title={article.title}
                        />
                        <button
                          type="button"
                          onClick={() => toggleSaved(article.slug)}
                          aria-label={
                            saved
                              ? `Remove ${article.title} from bookmarks`
                              : `Bookmark ${article.title}`
                          }
                          aria-pressed={saved}
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            saved
                              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                          }`}
                        >
                          <Bookmark
                            className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <h3 className="mt-1.5 font-serif text-lg font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                      <Link href={`/article/${article.slug}`} className="block py-0.5">
                        {article.title}
                      </Link>
                    </h3>

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {article.deck}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {author?.name ?? 'Flash Newss Desk'}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <time dateTime={article.datePublished}>
                          {formatEditorialDate(article.datePublished)}
                        </time>
                        <span className="inline-flex items-center gap-0.5 text-[11px]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {article.readTimeMinutes}m
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Brief Skeleton Shimmer Cards while Loading More */}
            {loadingMore &&
              Array.from({ length: Math.min(3, Math.max(1, remainingCount)) }).map((_, i) => (
                <div
                  key={`skeleton-${i}`}
                  aria-hidden="true"
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="aspect-[16/9] w-full bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-3 p-4">
                    <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-full rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
              ))}
          </div>

          {/* Automatic Infinite Scroll Sentinel + Accessible Fallback Button */}
          {hasMore ? (
            <div className="mt-8 flex flex-col items-center gap-3">
              <div
                ref={sentinelRef}
                data-testid="infinite-scroll-sentinel"
                aria-hidden="true"
                className="h-2 w-full"
              />
              <button
                type="button"
                data-testid="load-more-button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:border-slate-950 hover:bg-slate-950 hover:text-white disabled:opacity-60 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:border-white dark:hover:bg-white dark:hover:text-slate-950"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Loading more stories...</span>
                  </>
                ) : (
                  <span>
                    Load More Stories ({remainingCount} remaining)
                  </span>
                )}
              </button>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Showing {visibleArticles.length} of {knownTotal} stories · More load automatically as you scroll
              </p>
            </div>
          ) : (
            <p
              aria-live="polite"
              data-testid="all-stories-loaded"
              className="mt-8 text-center text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Showing all {filteredArticles.length} stories
            </p>
          )}

          {/* Crawlable HTML Pagination Links for Search Bots alongside Infinite Scroll */}
          <nav
            aria-label="Latest coverage crawlable pagination"
            data-testid="homepage-crawlable-pagination"
            className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800"
          >
            <span className="font-semibold text-slate-600 dark:text-slate-400">
              Archive Pages:
            </span>
            {[1, 2, 3, 4].map((pageNum) => (
              <Link
                key={pageNum}
                href={pageNum === 1 ? '/archive' : `/archive?page=${pageNum}`}
                rel={pageNum === 2 ? 'next' : undefined}
                className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-700 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                Page {pageNum}
              </Link>
            ))}
          </nav>
        </>
      )}
    </section>
  );
}
