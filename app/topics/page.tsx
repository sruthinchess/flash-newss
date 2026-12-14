import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FolderOpen, Hash, Layers } from 'lucide-react';
import { CATEGORIES } from '@/lib/news-data';
import { getAllArticles, getAllLiveTags } from '@/lib/article-store';
import { getSubcategoriesByCategory, resolveArticleSubcategory } from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  getSiteUrl,
} from '@/lib/discover';

export const revalidate = 3600;

export const metadata: Metadata = buildHubMetadata({
  title: 'Topics, Categories & Editorial Taxonomy',
  description:
    'Browse Flash Newss by primary news desk, Smartphones hub, secondary specialty sub-desk, and multi-article subject topic clusters.',
  canonicalPath: '/topics',
  keywords: ['Flash Newss topics', 'editorial taxonomy', 'news categories'],
});

export default function TopicsDirectoryPage() {
  const siteUrl = getSiteUrl();
  const articles = getAllArticles();
  const tags = getAllLiveTags();
  const substantiveTags = tags.filter((t) => t.count >= 2);

  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Topics Directory', path: '/topics' },
    ],
    siteUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="max-w-3xl">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            Editorial Taxonomy
          </span>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Topics, Desks &amp; Subject Index
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Navigate Flash Newss across 10 primary editorial desks, the dedicated{' '}
            <Link href="/smartphones" className="font-semibold text-[#B91C1C] underline dark:text-[#F87171]">
              Smartphones Hub
            </Link>
            , 21 specialized sub-desks, and {substantiveTags.length} indexed multi-article topic hubs.
          </p>
        </header>

        {/* Dedicated Flagship Cluster Banner */}
        <section
          aria-label="Featured topical hub"
          className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#B91C1C]/25 bg-red-50/40 p-5 sm:flex-row sm:items-center dark:border-[#F87171]/25 dark:bg-red-950/15"
        >
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
              Featured Authority Cluster
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">
              Smartphones Hub — Launches, Leaks, Chipsets &amp; Buying Guides
            </h2>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              Complete India and global smartphone coverage with transparent Confirmed vs. Leak labels and verified specs.
            </p>
          </div>
          <Link
            href="/smartphones"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#B91C1C] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#991B1B]"
          >
            <span>Open Smartphones Hub</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>

        {/* Primary & Secondary Category Hierarchy */}
        <section aria-labelledby="desks-heading" className="mt-10">
          <h2
            id="desks-heading"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white"
          >
            <FolderOpen className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Primary &amp; Secondary Categories</span>
          </h2>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {CATEGORIES.map((cat) => {
              const catArticles = articles.filter((a) => a.category === cat.slug);
              const subs = getSubcategoriesByCategory(cat.slug);
              return (
                <div
                  key={cat.slug}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                        Primary Desk
                      </span>
                      <h3 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">
                        <Link
                          href={`/category/${cat.slug}`}
                          className="hover:text-[#B91C1C] dark:hover:text-[#F87171]"
                        >
                          {cat.name}
                        </Link>
                      </h3>
                    </div>
                    <Link
                      href={`/category/${cat.slug}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:text-slate-300"
                    >
                      <span>{catArticles.length} reports</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    {cat.description}
                  </p>

                  <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      <span>Secondary Desks</span>
                    </span>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {subs.map((sub) => {
                        const subCount = catArticles.filter(
                          (a) => resolveArticleSubcategory(a).slug === sub.slug
                        ).length;
                        return (
                          <Link
                            key={sub.slug}
                            href={`/category/${cat.slug}/${sub.slug}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-[#B91C1C] hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-[#B91C1C]"
                          >
                            <span>{sub.name}</span>
                            <span className="text-[10px] opacity-70">{subCount}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Indexed Multi-Article Topic Hubs */}
        <section
          aria-labelledby="tags-heading"
          className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]"
        >
          <h2
            id="tags-heading"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white"
          >
            <Hash className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Indexed Multi-Article Topic Hubs ({substantiveTags.length})</span>
          </h2>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {substantiveTags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/tag/${tag.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:border-[#F87171]"
              >
                <span>{tag.name}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {tag.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
