import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronRight, Clock } from 'lucide-react';
import { getAuthorBySlug, getCategoryBySlug } from '@/lib/news-data';
import { getLiveArticlesBySubcategory } from '@/lib/article-store';
import {
  SUBCATEGORIES,
  getSubcategoriesByCategory,
  getSubcategoryInfo,
} from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildCategoryCollectionJsonLd,
  buildHubMetadata,
  formatEditorialDate,
  getSiteUrl,
} from '@/lib/discover';
import { EditorialImage } from '@/components/EditorialImage';
import type { CategorySlug, SubcategorySlug } from '@/lib/types';

export const dynamicParams = true;
export const revalidate = 3600;

export function generateStaticParams() {
  return SUBCATEGORIES.map((sub) => ({
    slug: sub.parent,
    subslug: sub.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}): Promise<Metadata> {
  const { slug, subslug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: 'Sub-desk Not Found' };

  const subcategory = getSubcategoryInfo(subslug, category.slug as CategorySlug);
  if (!subcategory) return { title: 'Sub-desk Not Found' };

  const articles = getLiveArticlesBySubcategory(
    category.slug as CategorySlug,
    subcategory.slug as SubcategorySlug
  );
  return buildHubMetadata({
    title: `${subcategory.name} — ${category.name}`,
    description: subcategory.description,
    canonicalPath: `/category/${category.slug}/${subcategory.slug}`,
    index: articles.length > 0,
    imageUrl: articles[0]?.image.url,
    imageAlt: articles[0]?.image.alt ?? `${subcategory.name} — ${category.name}`,
    imageWidth: articles[0]?.image.width,
    imageHeight: articles[0]?.image.height,
    keywords: [subcategory.name, category.name, 'Flash Newss'],
  });
}

export default async function SubcategoryPage({
  params,
}: {
  params: Promise<{ slug: string; subslug: string }>;
}) {
  const { slug, subslug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const subcategory = getSubcategoryInfo(subslug, category.slug as CategorySlug);
  if (!subcategory) notFound();

  const siteUrl = getSiteUrl();
  const articles = getLiveArticlesBySubcategory(
    category.slug as CategorySlug,
    subcategory.slug as SubcategorySlug
  );
  const siblingSubcategories = getSubcategoriesByCategory(
    category.slug as CategorySlug
  );

  const collectionSchema = buildCategoryCollectionJsonLd(
    category,
    articles,
    siteUrl,
    subcategory
  );
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: category.name, path: `/category/${category.slug}` },
      {
        name: subcategory.name,
        path: `/category/${category.slug}/${subcategory.slug}`,
      },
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

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link
            href={`/category/${category.slug}`}
            className="text-[#C8102E] hover:underline dark:text-[#F87171]"
          >
            {category.name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-semibold text-slate-900 dark:text-white">
            {subcategory.name}
          </span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C8102E]">
            {category.name} Sub-Desk
          </span>
          <h1 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            {subcategory.name}
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
            {subcategory.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              href={`/category/${category.slug}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              All {category.name}
            </Link>
            {siblingSubcategories.map((sub) => {
              const active = sub.slug === subcategory.slug;
              return (
                <Link
                  key={sub.slug}
                  href={`/category/${category.slug}/${sub.slug}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {sub.name}
                </Link>
              );
            })}
          </div>
        </header>

        {articles.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
              No dispatches filed in {subcategory.name} yet
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Browse the broader {category.name} desk for the latest verified coverage.
            </p>
            <Link
              href={`/category/${category.slug}`}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-[#C8102E] dark:bg-white dark:text-slate-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Return to {category.name}</span>
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => {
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
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">
                      {subcategory.name}
                    </span>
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
        )}
      </main>
    </>
  );
}
