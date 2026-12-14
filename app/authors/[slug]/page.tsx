import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Mail } from 'lucide-react';
import {
  AUTHORS,
  CATEGORIES,
  getAuthorBySlug,
} from '@/lib/news-data';
import { getLiveArticlesByAuthor } from '@/lib/article-store';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  buildPersonJsonLd,
  formatEditorialDate,
  getSiteUrl,
} from '@/lib/discover';
import { EditorialImage } from '@/components/EditorialImage';

export const revalidate = 3600;

interface AuthorPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return AUTHORS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) return { title: 'Author Not Found' };

  const articles = getLiveArticlesByAuthor(author.slug);
  return buildHubMetadata({
    title: `${author.name} — ${author.role}`,
    description: author.bio,
    canonicalPath: `/authors/${author.slug}`,
    imageUrl: articles[0]?.image.url,
    imageAlt: `${author.name} — ${author.role} at Flash Newss`,
    ogType: 'profile',
    keywords: [author.name, author.beat, 'Flash Newss'],
  });
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) notFound();

  const articles = getLiveArticlesByAuthor(author.slug);
  const siteUrl = getSiteUrl();
  const personJsonLd = buildPersonJsonLd(author, siteUrl);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Authors', path: '/authors' },
      { name: author.name, path: `/authors/${author.slug}` },
    ],
    siteUrl
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <Link
        href="/authors"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#B91C1C] dark:text-slate-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>All Verified Correspondents</span>
      </Link>

      <header className="mt-6 grid grid-cols-1 gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12 dark:border-slate-800">
        <div className="lg:col-span-8">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 font-serif text-xl font-bold text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {author.initials}
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
                {author.beat}
              </p>
              <h1 className="font-serif text-3xl font-bold text-slate-950 sm:text-4xl dark:text-white">
                {author.name}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {author.role} · Based in {author.location}
              </p>
            </div>
          </div>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-700 dark:text-slate-300">
            {author.bio}
          </p>

          <p className="mt-4 inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Direct newsroom contact:</span>
            <a
              href={`mailto:${author.email}`}
              className="font-semibold text-slate-900 hover:text-[#C8102E] hover:underline dark:text-slate-200"
            >
              {author.email}
            </a>
          </p>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
            Correspondent Credentials
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
            {author.credentials.map((cred) => (
              <li
                key={cred}
                className="border-t border-slate-200 pt-2.5 first:border-t-0 first:pt-0 dark:border-slate-800"
              >
                {cred}
              </li>
            ))}
          </ul>
        </aside>
      </header>

      <section aria-labelledby="author-archive-heading" className="mt-10">
        <h2
          id="author-archive-heading"
          className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
        >
          Recent Reporting ({articles.length})
        </h2>

        <div className="mt-6 divide-y divide-slate-200 dark:divide-slate-800">
          {articles.map((article, index) => {
            const catName =
              CATEGORIES.find((c) => c.slug === article.category)?.name ??
              article.category;
            return (
              <article
                key={article.slug}
                className="group grid grid-cols-1 items-start gap-6 py-7 md:grid-cols-12"
              >
                <div className="md:col-span-8">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <Link
                      href={`/category/${article.category}`}
                      className="font-bold uppercase tracking-wider text-[#C8102E] hover:underline"
                    >
                      {catName}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <span>{article.location}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={article.datePublished}>
                      {formatEditorialDate(article.datePublished)}
                    </time>
                  </div>

                  <h3 className="mt-2 font-serif text-2xl font-bold leading-snug text-slate-950 dark:text-white">
                    <Link
                      href={`/article/${article.slug}`}
                      className="transition-colors hover:text-[#C8102E] dark:hover:text-[#F87171]"
                    >
                      {article.title}
                    </Link>
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {article.deck}
                  </p>
                </div>

                <Link
                  href={`/article/${article.slug}`}
                  className="block overflow-hidden rounded-xl md:col-span-4"
                  tabIndex={-1}
                >
                  <EditorialImage
                    src={article.image.url}
                    alt={article.image.alt}
                    sizes="(max-width: 768px) 100vw, 380px"
                    priority={index === 0}
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
