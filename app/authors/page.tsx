import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ChevronRight, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { AUTHORS, PUBLICATION } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  buildPersonJsonLd,
  getSiteUrl,
} from '@/lib/discover';

export const revalidate = 300;

export const metadata: Metadata = buildHubMetadata({
  title: 'Newsroom Masthead & Verified Correspondents',
  description:
    'Meet the journalists, editors, and specialist beat correspondents behind Flash Newss across Tech, AI, Business, India, Telangana, and Sports.',
  canonicalPath: '/authors',
  keywords: ['Flash Newss correspondents', 'newsroom masthead', 'editorial team'],
});

export default function AuthorsMastheadPage() {
  const siteUrl = getSiteUrl();
  const articles = getAllArticles();

  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Authors & Masthead', path: '/authors' },
    ],
    siteUrl
  );

  const staffSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${siteUrl}/authors`,
    url: `${siteUrl}/authors`,
    name: `${PUBLICATION.name} Newsroom Masthead & Correspondents`,
    description:
      'Editorial leadership and verified specialist journalists at Flash Newss.',
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    ...(articles[0]?.dateModified ? { dateModified: articles[0].dateModified } : {}),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${siteUrl}${articles[0]?.image.url ?? '/images/real-telegram-news-feed-v2.jpg'}`,
      width: 1376,
      height: 768,
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: PUBLICATION.name,
      url: siteUrl,
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: AUTHORS.length,
      itemListElement: AUTHORS.map((author, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: buildPersonJsonLd(author, siteUrl),
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(staffSchema) }}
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
          <span className="font-semibold text-slate-900 dark:text-white">
            Authors &amp; Masthead
          </span>
        </nav>

        <header className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Verified Editorial Masthead</span>
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Flash Newss Correspondents &amp; Desk Editors
          </h1>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
            Every report published on {PUBLICATION.name} is reviewed and attributed to a named
            correspondent with transparent beat credentials, bureau accountability, and adherence to
            our{' '}
            <Link
              href="/editorial-policy"
              className="font-semibold text-[#B91C1C] underline hover:text-[#991B1B] dark:text-[#F87171]"
            >
              Editorial &amp; Fact-Checking Policy
            </Link>
            .
          </p>
        </header>

        <section aria-label="Verified correspondents" className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {AUTHORS.map((author) => {
            const count = articles.filter((a) => a.authorSlug === author.slug).length;
            return (
              <article
                key={author.slug}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-base font-extrabold text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      {author.initials}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                        {author.beat}
                      </span>
                      <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">
                        <Link
                          href={`/authors/${author.slug}`}
                          className="hover:text-[#B91C1C] hover:underline dark:hover:text-[#F87171]"
                        >
                          {author.name}
                        </Link>
                      </h2>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {author.role}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {count} reports
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {author.bio}
                </p>

                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  {author.credentials.slice(0, 2).map((cred) => (
                    <li key={cred} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B91C1C]" />
                      <span>{cred}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {author.location}
                    </span>
                    <a
                      href={`mailto:${author.email}`}
                      className="inline-flex items-center gap-1 hover:text-[#B91C1C] hover:underline dark:hover:text-[#F87171]"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      {author.email}
                    </a>
                  </div>

                  <Link
                    href={`/authors/${author.slug}`}
                    className="inline-flex items-center gap-1 font-bold text-[#B91C1C] hover:underline dark:text-[#F87171]"
                  >
                    <span>View archive</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </>
  );
}
