import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Newspaper,
  Rss,
  Search,
  Sparkles,
} from 'lucide-react';
import { AUTHORS, CATEGORIES, PUBLICATION, getAuthorBySlug, getCategoryBySlug } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { resolveArticleSubcategory } from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  buildItemListJsonLd,
  filterAndSearchArticles,
  formatEditorialTimestamp,
  getSiteUrl,
} from '@/lib/discover';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';
import { EditorialImage } from '@/components/EditorialImage';
import { InfiniteCrawlablePagination } from '@/components/InfiniteCrawlablePagination';

export const dynamic = 'force-dynamic';

const ARCHIVE_PAGE_SIZE = 30;

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string; q?: string }>;
}): Promise<Metadata> {
  const params = searchParams ? await searchParams : {};
  const query = (params.q ?? '').trim();
  const pageNum = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);

  const articles = getAllArticles();
  const leadImage = articles[0]?.image;

  if (query) {
    return buildHubMetadata({
      title: `Search Results for “${query}” — News Archive`,
      description: `Search results across Flash Newss reporting matching “${query}”. Browse verified dispatches, explainers, and analysis across every desk.`,
      canonicalPath: '/archive',
      imageUrl: leadImage?.url,
      imageAlt: leadImage?.alt,
      index: false,
    });
  }

  const canonical = pageNum > 1 ? `/archive?page=${pageNum}` : '/archive';
  return buildHubMetadata({
    title:
      pageNum > 1
        ? `News Archive — Page ${pageNum}`
        : 'Complete News Archive & Editorial Directory',
    description:
      'Browse the complete chronological news archive of Flash Newss dispatches across Technology, AI, India, Telangana, Business, Sports, Entertainment, Gaming, and Science.',
    canonicalPath: canonical,
    imageUrl: leadImage?.url,
    imageAlt: leadImage?.alt,
    keywords: ['Flash Newss archive', 'news directory', 'breaking news archive'],
  });
}

export default async function ArticleArchiveIndexPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string; q?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  const searchQuery = (resolvedParams.q ?? '').trim();
  const requestedPage = Number.parseInt(resolvedParams.page ?? '1', 10);

  const siteUrl = getSiteUrl();
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved: articles } = filterApprovedArticlesForIndexing(
    getAllArticles(),
    overrides
  );
  const authorsBySlug = Object.fromEntries(AUTHORS.map((a) => [a.slug, a]));
  const matchedArticles = searchQuery
    ? filterAndSearchArticles(articles, { query: searchQuery, authorsBySlug })
    : articles;

  const totalPages = Math.max(1, Math.ceil(matchedArticles.length / ARCHIVE_PAGE_SIZE));
  const currentPage = Number.isFinite(requestedPage)
    ? Math.max(1, Math.min(totalPages, requestedPage))
    : 1;

  const startIndex = (currentPage - 1) * ARCHIVE_PAGE_SIZE;
  const pageArticles = matchedArticles.slice(startIndex, startIndex + ARCHIVE_PAGE_SIZE);

  const buildArchiveHref = (pageNum: number) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (pageNum > 1) params.set('page', String(pageNum));
    const qs = params.toString();
    return qs ? `/archive?${qs}` : '/archive';
  };

  const enrichedPageArticles = pageArticles.map((article) => ({
    article,
    author: getAuthorBySlug(article.authorSlug),
    category: getCategoryBySlug(article.category),
    subcategory: resolveArticleSubcategory(article),
  }));

  const itemListSchema = buildItemListJsonLd(
    pageArticles,
    siteUrl,
    `${PUBLICATION.name} News Archive — Page ${currentPage}`
  );

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': currentPage > 1 ? `${siteUrl}/archive?page=${currentPage}` : `${siteUrl}/archive`,
    url: currentPage > 1 ? `${siteUrl}/archive?page=${currentPage}` : `${siteUrl}/archive`,
    name: `${PUBLICATION.name} News Archive & Editorial Directory`,
    description:
      'Complete chronological news archive of verified Flash Newss reports across all ten editorial desks.',
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    ...(pageArticles[0]?.dateModified ? { dateModified: pageArticles[0].dateModified } : {}),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${siteUrl}${pageArticles[0]?.image.url ?? '/images/real-telegram-news-feed-v2.jpg'}`,
      width: 1376,
      height: 768,
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: PUBLICATION.name,
      url: siteUrl,
    },
    mainEntity: itemListSchema,
  };

  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'News Archive', path: '/archive' },
    ],
    siteUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">
            News Archive
          </span>
        </nav>

        {/* Clean Editorial Header */}
        <header className="rounded-2xl border border-slate-200 bg-slate-50/90 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#B91C1C] dark:text-[#F87171]">
                <Newspaper className="h-4 w-4" aria-hidden="true" />
                <span>Complete Editorial Archive</span>
              </div>
              <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {PUBLICATION.name} News Archive ({articles.length} Reports)
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Browse every report, explainer, and breaking dispatch published by {PUBLICATION.name}{' '}
                across our ten editorial desks. Filter chronologically below or jump straight to
                your preferred beat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/feed.xml"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Rss className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
                <span>RSS Feed</span>
              </a>
              <Link
                href="/topics"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <span>Topics Directory</span>
              </Link>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200/80 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <Link href="/editorial-policy" className="font-semibold hover:text-[#B91C1C] hover:underline">
              Editorial Policy
            </Link>
            <Link href="/authors" className="font-semibold hover:text-[#B91C1C] hover:underline">
              Correspondents &amp; Masthead
            </Link>
            <Link href="/about" className="font-semibold hover:text-[#B91C1C] hover:underline">
              About Us
            </Link>
            <Link href="/contact" className="font-semibold hover:text-[#B91C1C] hover:underline">
              Corrections &amp; Contact
            </Link>
          </div>
        </header>

        {/* Archive Search Bar */}
        <section aria-label="Search news archive" className="mt-6">
          <form
            action="/archive"
            method="get"
            role="search"
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <label htmlFor="archive-search-input" className="sr-only">
              Search all {articles.length} Flash Newss articles
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="archive-search-input"
                type="search"
                name="q"
                defaultValue={searchQuery}
                placeholder={`Search ${articles.length} reports by headline, city, topic, or correspondent...`}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 dark:border-slate-700 dark:bg-[#111827] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-xl bg-[#B91C1C] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#991B1B]"
              >
                Search Archive
              </button>
              {searchQuery && (
                <Link
                  href="/archive"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Clear
                </Link>
              )}
            </div>
          </form>
        </section>

        {/* Quick Section Jump Links */}
        <section aria-label="Filter archive by editorial desk" className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Jump to Desk:
            </span>
            {CATEGORIES.map((cat) => (
              <a
                key={cat.slug}
                href={`#desk-${cat.slug}`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300"
              >
                {cat.name}
              </a>
            ))}
          </div>
        </section>

        {/* Chronological News Archive */}
        <section aria-labelledby="chronological-index-heading" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2
              id="chronological-index-heading"
              className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
            >
              {searchQuery
                ? `Search Results for “${searchQuery}” (${matchedArticles.length} found)`
                : `Latest Dispatches (Page ${currentPage} of ${totalPages})`}
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {matchedArticles.length > 0
                ? `Showing ${startIndex + 1}–${startIndex + pageArticles.length} of ${matchedArticles.length} reports`
                : '0 matching reports'}
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
            {enrichedPageArticles.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  No reports matched “{searchQuery}”
                </p>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Try searching for broader keywords such as cricket, smartphones, AI, markets, or Hyderabad.
                </p>
                <Link
                  href="/archive"
                  className="mt-4 inline-flex items-center rounded-xl bg-[#B91C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#991B1B]"
                >
                  View All {articles.length} Reports
                </Link>
              </div>
            ) : (
              enrichedPageArticles.map(({ article, author, category, subcategory }) => (
                <article
                  key={article.slug}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center dark:hover:bg-slate-900/50"
                >
                  <Link
                    href={`/article/${article.slug}`}
                    tabIndex={-1}
                    className="block w-full shrink-0 overflow-hidden rounded-xl sm:w-44"
                  >
                    <EditorialImage
                      src={article.image.url}
                      alt={article.image.alt}
                      sizes="(max-width: 640px) 92vw, 176px"
                      aspectClass="aspect-[16/10]"
                      className="transition-transform duration-300 hover:scale-105"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Link
                        href={`/category/${article.category}`}
                        className="rounded bg-[#C8102E]/10 px-2 py-0.5 font-bold uppercase tracking-wider text-[#C8102E] dark:bg-[#C8102E]/20 dark:text-[#F87171]"
                      >
                        {category?.name ?? article.category}
                      </Link>
                      <Link
                        href={`/category/${article.category}/${subcategory.slug}`}
                        className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {subcategory.name}
                      </Link>
                      {article.trendingTopic && (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>{article.trendingTopic}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-slate-950 hover:text-[#C8102E] dark:text-white dark:hover:text-[#F87171]">
                      <Link href={`/article/${article.slug}`}>{article.title}</Link>
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {article.deck}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      {author && (
                        <span>
                          By{' '}
                          <Link
                            href={`/authors/${author.slug}`}
                            className="font-semibold text-slate-700 hover:underline dark:text-slate-200"
                          >
                            {author.name}
                          </Link>
                        </span>
                      )}
                      <time dateTime={article.datePublished}>
                        {formatEditorialTimestamp(article.datePublished)}
                      </time>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {article.readTimeMinutes} min read
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center">
                    <Link
                      href={`/article/${article.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#C8102E] hover:underline dark:text-[#F87171]"
                    >
                      <span>Read Report</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>

          {!searchQuery && totalPages > 1 && (
            <InfiniteCrawlablePagination
              categorySlug="all"
              categoryName="Archive"
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={ARCHIVE_PAGE_SIZE}
              totalArticles={matchedArticles.length}
              initialOffsetEnd={startIndex + pageArticles.length}
              authorsBySlug={Object.fromEntries(
                AUTHORS.map((a) => [a.slug, a.name])
              )}
              basePath="/archive"
            />
          )}

          {/* SSR Pagination Controls */}
          {totalPages > 1 && (
            <nav
              aria-label="Archive pagination"
              className="mt-6 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                {currentPage > 1 ? (
                  <Link
                    href={buildArchiveHref(currentPage - 1)}
                    rel="prev"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous Page</span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-600">
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous Page</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <Link
                    key={pageNum}
                    href={buildArchiveHref(pageNum)}
                    aria-current={pageNum === currentPage ? 'page' : undefined}
                    className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                      pageNum === currentPage
                        ? 'bg-[#B91C1C] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {pageNum}
                  </Link>
                ))}
              </div>

              <div>
                {currentPage < totalPages ? (
                  <Link
                    href={buildArchiveHref(currentPage + 1)}
                    rel="next"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-600">
                    <span>Next Page</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
            </nav>
          )}
        </section>

        {/* Category-Grouped Crawl Directory */}
        <section aria-labelledby="by-category-heading" className="mt-14">
          <h2
            id="by-category-heading"
            className="border-b border-slate-200 pb-3 font-serif text-2xl font-bold text-slate-950 dark:border-slate-800 dark:text-white"
          >
            Reports by Editorial Desk
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {CATEGORIES.map((cat) => {
              const deskArticles = articles.filter(
                (item) => item.category === cat.slug
              );
              const featuredDeskArticles = deskArticles.slice(0, 8);
              const remainingDeskArticles = deskArticles.slice(8);
              return (
                <section
                  key={cat.slug}
                  id={`desk-${cat.slug}`}
                  className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <Link
                      href={`/category/${cat.slug}`}
                      className="font-serif text-lg font-bold text-slate-950 hover:text-[#C8102E] dark:text-white"
                    >
                      {cat.name}
                    </Link>
                    <Link
                      href={`/category/${cat.slug}`}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 hover:text-[#C8102E] dark:bg-slate-800 dark:text-slate-200"
                    >
                      {deskArticles.length} indexed reports →
                    </Link>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-sm">
                    {featuredDeskArticles.map((article) => (
                      <li key={article.slug} className="flex items-start gap-2">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8102E]" />
                        <Link
                          href={`/article/${article.slug}`}
                          className="font-medium text-slate-800 hover:text-[#C8102E] hover:underline dark:text-slate-200 dark:hover:text-[#F87171]"
                        >
                          {article.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {remainingDeskArticles.length > 0 && (
                    <details className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <summary className="cursor-pointer select-none text-xs font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                        Complete {cat.name} Archive ({remainingDeskArticles.length} more reports)
                      </summary>
                      <ul className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-2 text-xs">
                        {remainingDeskArticles.map((article) => (
                          <li key={article.slug} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                            <Link
                              href={`/article/${article.slug}`}
                              className="text-slate-700 hover:text-[#C8102E] hover:underline dark:text-slate-300 dark:hover:text-[#F87171]"
                            >
                              {article.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </section>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}
