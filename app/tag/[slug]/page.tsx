import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Clock, Hash } from 'lucide-react';
import { getAuthorBySlug, getCategoryBySlug } from '@/lib/news-data';
import { getAllLiveTags, getLiveArticlesByTag } from '@/lib/article-store';
import { resolveArticleSubcategory } from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  buildTagCollectionJsonLd,
  formatEditorialDate,
  getSiteUrl,
} from '@/lib/discover';
import { EditorialImage } from '@/components/EditorialImage';

export const dynamicParams = true;

export const revalidate = 3600;

export function generateStaticParams() {
  return getAllLiveTags()
    .filter((tag) => tag.count >= 6)
    .map((tag) => ({ slug: tag.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { tagName, articles } = getLiveArticlesByTag(slug);
  if (!tagName) return { title: 'Topic Not Found' };

  const isSubstantiveHub = articles.length >= 6;
  return buildHubMetadata({
    title: `${tagName} — Topic Coverage`,
    description: `Verified international reporting, analysis, and breaking news tagged with ${tagName} on Flash Newss.`,
    canonicalPath: `/tag/${slug}`,
    imageUrl: articles[0]?.image.url,
    imageAlt: articles[0]?.image.alt ?? `${tagName} — Flash Newss`,
    imageWidth: articles[0]?.image.width,
    imageHeight: articles[0]?.image.height,
    index: isSubstantiveHub,
    keywords: [tagName, `${tagName} news`, 'Flash Newss'],
  });
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { tagName, articles } = getLiveArticlesByTag(slug);
  if (!tagName || articles.length === 0) notFound();

  const siteUrl = getSiteUrl();
  const tagSchema = buildTagCollectionJsonLd(tagName, slug, articles, siteUrl);
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Topics', path: '/topics' },
      { name: tagName, path: `/tag/${slug}` },
    ],
    siteUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(tagSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link href="/topics" className="hover:text-slate-950 dark:hover:text-white">
            Topics
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">
            {tagName}
          </span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Topic Archive</span>
          </div>
          <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {tagName}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {articles.length} verified report{articles.length === 1 ? '' : 's'} tagged under {tagName}.
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => {
            const cat = getCategoryBySlug(article.category);
            const sub = resolveArticleSubcategory(article);
            const author = getAuthorBySlug(article.authorSlug);

            return (
              <article
                key={article.slug}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
              >
                <Link href={`/article/${article.slug}`} className="block overflow-hidden">
                  <EditorialImage
                    src={article.image.url}
                    alt={article.image.alt}
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <Link
                      href={`/category/${article.category}`}
                      className="font-bold uppercase tracking-wider text-[#C8102E] hover:underline"
                    >
                      {cat?.name ?? article.category}
                    </Link>
                    <span className="text-slate-300 dark:text-slate-700">·</span>
                    <Link
                      href={`/category/${article.category}/${sub.slug}`}
                      className="text-slate-500 hover:text-slate-900 dark:text-slate-400"
                    >
                      {sub.name}
                    </Link>
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-bold leading-snug text-slate-950 group-hover:text-[#C8102E] dark:text-white dark:group-hover:text-[#F87171]">
                    <Link href={`/article/${article.slug}`}>{article.title}</Link>
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {article.deck}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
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
        </div>
      </main>
    </>
  );
}
