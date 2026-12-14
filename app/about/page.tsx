import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AUTHORS, PUBLICATION } from '@/lib/news-data';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  getSiteUrl,
} from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'About Flash Newss',
  description:
    'Learn about Flash Newss, our global reporting bureaus, primary-source verification workflow, corrections policy, and correspondents.',
  canonicalPath: '/about',
  keywords: ['About Flash Newss', 'global newsroom', 'verification workflow'],
});

export default function AboutPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'About', path: '/about' },
    ],
    siteUrl
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#C8102E] dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Front Page</span>
      </Link>

      <header className="mt-6 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-bold uppercase tracking-wider text-[#C8102E]">
          {PUBLICATION.headquarters} · Est. {PUBLICATION.foundedYear}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 sm:text-5xl dark:text-white">
          About {PUBLICATION.name}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {PUBLICATION.description}
        </p>
      </header>

      <section className="mt-10 space-y-5 text-base leading-[1.8] text-slate-700 dark:text-slate-300">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          Reporting &amp; Verification Process
        </h2>
        <p>
          Every article published on {PUBLICATION.name}—across Technology, Movies &amp; Cinema, Gaming,
          Business, India, Telangana, Sports, and World News—is written and edited by a named human
          correspondent with documented beat expertise. Before publication, stories are verified against
          primary records including official studio and manufacturer announcements, regulatory filings,
          box-office trade tracking, engineering documentation, and on-the-record reporting.
        </p>
        <p>
          We maintain transparent publication and revision timestamps on every story. Read our full{' '}
          <Link href="/editorial-policy" className="font-semibold text-[#C8102E] hover:underline">
            Editorial Policy
          </Link>{' '}
          or reach our corrections desk at{' '}
          <a
            href={`mailto:${PUBLICATION.correctionsEmail}`}
            className="font-semibold text-[#C8102E] hover:underline"
          >
            {PUBLICATION.correctionsEmail}
          </a>
          .
        </p>
      </section>

      <section
        id="ownership"
        className="mt-10 scroll-mt-24 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]"
      >
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          Ownership, Funding &amp; Editorial Independence
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <p>
            {PUBLICATION.name} is independently owned and operated by{' '}
            <strong className="font-semibold text-slate-950 dark:text-white">
              {PUBLICATION.legalName}
            </strong>
            , headquartered across reporting bureaus in Hyderabad, Singapore, London, and New York.
            Our digital publication operates free of subscription paywalls so verified public-interest
            reporting remains accessible globally.
          </p>
          <p>
            Operations are funded exclusively through standard programmatic display advertising
            (verified via{' '}
            <a href="/ads.txt" className="font-semibold text-[#C8102E] hover:underline">
              ads.txt
            </a>
            ). We maintain a strict firewall between commercial advertising operations and editorial
            decisions: advertisers have zero input into story selection, sourcing, product assessments,
            or corrections. Review our{' '}
            <Link href="/disclaimer" className="font-semibold text-[#C8102E] hover:underline">
              Advertising Disclosure
            </Link>{' '}
            and{' '}
            <Link href="/contact" className="font-semibold text-[#C8102E] hover:underline">
              Regional Bureau Contacts
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="mt-12 border-t border-slate-200 pt-8 dark:border-slate-800">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          Newsroom Correspondents
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {AUTHORS.map((author) => (
            <div
              key={author.slug}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
            >
              <Link
                href={`/authors/${author.slug}`}
                className="font-serif text-lg font-bold text-slate-950 hover:text-[#C8102E] hover:underline dark:text-white dark:hover:text-[#F87171]"
              >
                {author.name}
              </Link>
              <p className="mt-0.5 text-xs font-semibold text-[#C8102E]">{author.role}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {author.bio}
              </p>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {author.location} · {author.email}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
