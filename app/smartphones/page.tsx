import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock, Smartphone } from 'lucide-react';
import { getAuthorBySlug, getCategoryBySlug, PUBLICATION } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  buildItemListJsonLd,
  formatEditorialDate,
  getSiteUrl,
} from '@/lib/discover';
import {
  classifyArticleVerificationStatus,
  isSmartphoneArticle,
} from '@/lib/editorial-intel';
import { EditorialImage } from '@/components/EditorialImage';

export const revalidate = 3600;

const PAGE_SIZE = 12;

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const params = searchParams ? await searchParams : {};
  const pageNum = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);
  const phoneArticles = getAllArticles().filter(isSmartphoneArticle);
  const canonical = pageNum > 1 ? `/smartphones?page=${pageNum}` : '/smartphones';
  const title =
    pageNum > 1
      ? `Smartphones Hub: Launches, Reviews & Buying Guides (Page ${pageNum})`
      : 'Smartphones Hub: India & Global Launches, Leaks, OS Updates & Buying Guides';
  const description =
    'Track upcoming smartphone launches in India and globally, Android and iOS updates, flagship chipsets, verified specs, leaks, and buying guides.';

  return buildHubMetadata({
    title,
    description,
    canonicalPath: canonical,
    imageUrl: phoneArticles[0]?.image.url,
    imageAlt: phoneArticles[0]?.image.alt ?? 'Flash Newss Smartphones Hub',
    keywords: ['smartphones India', 'Android 18', 'Google Pixel 11', 'iPhone 18 Pro', 'Flash Newss'],
  });
}

export default async function SmartphonesHubPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const requestedPage = Number.parseInt(params.page ?? '1', 10);

  const siteUrl = getSiteUrl();
  const phoneArticles = getAllArticles().filter(isSmartphoneArticle);
  const totalPages = Math.max(1, Math.ceil(phoneArticles.length / PAGE_SIZE));
  const currentPage = Number.isFinite(requestedPage)
    ? Math.max(1, Math.min(totalPages, requestedPage))
    : 1;
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = phoneArticles.slice(start, start + PAGE_SIZE);

  const pageUrl =
    currentPage > 1 ? `${siteUrl}/smartphones?page=${currentPage}` : `${siteUrl}/smartphones`;

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl,
    url: pageUrl,
    name: `${PUBLICATION.name} Smartphones Hub`,
    description:
      'Comprehensive topical authority hub for smartphone launches, operating system updates, mobile silicon, leaks, and India buying guides.',
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    ...(pageItems[0]?.dateModified ? { dateModified: pageItems[0].dateModified } : {}),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${siteUrl}${pageItems[0]?.image.url ?? '/images/real-telegram-news-feed-v2.jpg'}`,
      width: 1376,
      height: 768,
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: PUBLICATION.name,
      url: siteUrl,
    },
    mainEntity: buildItemListJsonLd(
      pageItems,
      siteUrl,
      `Flash Newss Smartphones Hub — Page ${currentPage}`
    ),
  };

  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Technology', path: '/category/technology' },
      { name: 'Smartphones Hub', path: '/smartphones' },
    ],
    siteUrl
  );

  const buildPageHref = (page: number) =>
    page > 1 ? `/smartphones?page=${page}` : '/smartphones';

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
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/category/technology" className="hover:text-slate-950 dark:hover:text-white">
            Technology
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">Smartphones Hub</span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Topical Authority Hub · {phoneArticles.length} Reports</span>
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Smartphones: Launches, Leaks, Chipsets &amp; Buying Guides
          </h1>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
            Dedicated coverage of Android and iOS releases, India and global launch calendars,
            Snapdragon flagship silicon, camera and battery breakdowns, and transparently labeled
            pre-release leaks versus official manufacturer announcements.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <Link
              href="/category/technology"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Technology Desk
            </Link>
            <Link
              href="/category/artificial-intelligence"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              AI on Mobile
            </Link>
            <Link
              href="/category/gaming"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Mobile Gaming
            </Link>
            <Link
              href="/archive"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Full Archive
            </Link>
          </div>
        </header>

        <section aria-label="Smartphone reports" className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((article, idx) => {
            const author = getAuthorBySlug(article.authorSlug);
            const cat = getCategoryBySlug(article.category);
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
                    <span className="text-[#B91C1C] dark:text-[#F87171]">
                      {cat?.name ?? article.category}
                    </span>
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

        {totalPages > 1 && (
          <nav
            aria-label="Smartphones pagination"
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
