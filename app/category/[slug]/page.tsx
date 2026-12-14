import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, Clock, Hash, Layers } from 'lucide-react';
import { CATEGORIES, getAuthorBySlug, getCategoryBySlug } from '@/lib/news-data';
import { getLiveArticlesByCategory } from '@/lib/article-store';
import {
  collectAllTags,
  getSubcategoriesByCategory,
  resolveArticleSubcategory,
} from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildCategoryCollectionJsonLd,
  buildHubMetadata,
  formatEditorialDate,
  getSiteUrl,
} from '@/lib/discover';
import { classifyArticleVerificationStatus } from '@/lib/editorial-intel';
import { EditorialImage } from '@/components/EditorialImage';
import { FollowCategoryButton } from '@/components/FollowCategoryButton';
import { InfiniteCrawlablePagination } from '@/components/InfiniteCrawlablePagination';
import type { CategorySlug } from '@/lib/types';

export const dynamicParams = true;
export const revalidate = 3600;

const CATEGORY_PAGE_SIZE = 12;

export function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ slug: cat.slug }));
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const pageNum = Math.max(1, Number.parseInt(resolvedSearch.page ?? '1', 10) || 1);
  const category = getCategoryBySlug(slug);
  if (!category) return { title: 'Section Not Found' };

  const articles = getLiveArticlesByCategory(category.slug as CategorySlug);
  const canonicalPath =
    pageNum > 1 ? `/category/${category.slug}?page=${pageNum}` : `/category/${category.slug}`;
  return buildHubMetadata({
    title:
      pageNum > 1
        ? `${category.name} News & Verified Reporting — Page ${pageNum}`
        : `${category.name} News & Verified Reporting`,
    description: category.description,
    canonicalPath,
    imageUrl: articles[0]?.image.url,
    imageAlt: articles[0]?.image.alt ?? `${category.name} — Flash Newss`,
    imageWidth: articles[0]?.image.width,
    imageHeight: articles[0]?.image.height,
    keywords: [category.name, `${category.name} news`, 'Flash Newss', 'verified reporting'],
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const requestedPage = Number.parseInt(resolvedSearch.page ?? '1', 10);

  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const siteUrl = getSiteUrl();
  const articles = getLiveArticlesByCategory(category.slug as CategorySlug);
  const subcategories = getSubcategoriesByCategory(category.slug as CategorySlug);
  const deskTags = collectAllTags(articles).filter((t) => t.count >= 2);

  const totalPages = Math.max(1, Math.ceil(articles.length / CATEGORY_PAGE_SIZE));
  const currentPage = Number.isFinite(requestedPage)
    ? Math.max(1, Math.min(totalPages, requestedPage))
    : 1;
  const startIndex = (currentPage - 1) * CATEGORY_PAGE_SIZE;
  const pageArticles = articles.slice(startIndex, startIndex + CATEGORY_PAGE_SIZE);

  const collectionSchema = buildCategoryCollectionJsonLd(
    category,
    pageArticles,
    siteUrl
  );
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: category.name, path: `/category/${category.slug}` },
    ],
    siteUrl
  );

  const buildPageHref = (page: number) =>
    page > 1 ? `/category/${category.slug}?page=${page}` : `/category/${category.slug}`;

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
          className="mb-5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">
            {category.name}
          </span>
        </nav>

        {/* Section Masthead */}
        <header className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
                Flash Newss Desk · {articles.length} Verified Reports
              </span>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {category.name}
              </h1>
            </div>
            <FollowCategoryButton
              categorySlug={category.slug}
              categoryName={category.name}
            />
          </div>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
            {category.description}
          </p>

          {/* Secondary Categories */}
          {subcategories.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sub-desks:</span>
              </span>
              {subcategories.map((sub) => (
                <Link
                  key={sub.slug}
                  href={`/category/${category.slug}/${sub.slug}`}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#F87171] dark:hover:text-[#F87171]"
                >
                  {sub.name}
                </Link>
              ))}
              {category.slug === 'technology' && (
                <Link
                  href="/smartphones"
                  className="rounded-lg border border-[#B91C1C]/40 bg-[#B91C1C]/5 px-3 py-1.5 text-xs font-bold text-[#B91C1C] transition-colors hover:bg-[#B91C1C] hover:text-white dark:border-[#F87171]/40 dark:text-[#F87171]"
                >
                  Smartphones Hub →
                </Link>
              )}
            </div>
          )}

          {/* Topic Tags (Multi-article hubs only) */}
          {deskTags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <Hash className="h-3 w-3" aria-hidden="true" />
                <span>Topics:</span>
              </span>
              {deskTags.slice(0, 8).map((tag) => (
                <Link
                  key={tag.slug}
                  href={`/tag/${tag.slug}`}
                  className="rounded-md bg-slate-200/80 px-2.5 py-1 text-[11px] font-medium text-slate-800 transition-colors hover:bg-[#B91C1C] hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-[#B91C1C]"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          )}
        </header>

        {/* Server-Rendered Crawlable Article Grid */}
        <section
          aria-label={`${category.name} articles page ${currentPage}`}
          className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {pageArticles.map((article, idx) => {
            const author = getAuthorBySlug(article.authorSlug);
            const sub = resolveArticleSubcategory(article);
            const verification = classifyArticleVerificationStatus(article);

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
                    priority={currentPage === 1 && idx === 0}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <Link
                      href={`/category/${category.slug}/${sub.slug}`}
                      className="text-[#B91C1C] hover:underline dark:text-[#F87171]"
                    >
                      {sub.name}
                    </Link>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {verification.shortLabel}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold leading-snug text-slate-950 transition-colors group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                    <Link href={`/article/${article.slug}`}>{article.title}</Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {article.deck}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>{author?.name ?? 'Flash Newss Desk'}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatEditorialDate(article.datePublished)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Progressive Infinite Scrolling paired with Crawlable SSR Pagination */}
        {totalPages > 1 && (
          <InfiniteCrawlablePagination
            categorySlug={category.slug}
            categoryName={category.name}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={CATEGORY_PAGE_SIZE}
            totalArticles={articles.length}
            initialOffsetEnd={startIndex + pageArticles.length}
            authorsBySlug={Object.fromEntries(
              articles.map((a) => [
                a.authorSlug,
                getAuthorBySlug(a.authorSlug)?.name ?? 'Flash Newss Desk',
              ])
            )}
            basePath={`/category/${category.slug}`}
          />
        )}

        {/* Crawlable SSR Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label={`${category.name} pagination`}
            className="mt-8 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              {currentPage > 1 ? (
                <Link
                  href={buildPageHref(currentPage - 1)}
                  rel="prev"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-600">
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <Link
                  key={pageNum}
                  href={buildPageHref(pageNum)}
                  aria-current={pageNum === currentPage ? 'page' : undefined}
                  className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg px-2.5 text-xs font-semibold ${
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
                  href={buildPageHref(currentPage + 1)}
                  rel="next"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-600">
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </div>
          </nav>
        )}
      </main>
    </>
  );
}
