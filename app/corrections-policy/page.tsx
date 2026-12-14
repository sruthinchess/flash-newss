import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildBreadcrumbJsonLd, buildHubMetadata, getSiteUrl } from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Corrections Policy',
  description:
    'How Flash Newss handles factual error reports, editorial updates, timestamped correction logs, and transparency for readers.',
  canonicalPath: '/corrections-policy',
  keywords: ['corrections policy', 'Flash Newss corrections', 'journalistic accountability'],
});

export default function CorrectionsPolicyPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Corrections Policy', path: '/corrections-policy' },
    ],
    siteUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#C8102E] dark:text-slate-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Front Page</span>
        </Link>

        <header className="mt-6 border-b border-slate-200 pb-6 dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
            Editorial Accountability · Updated December 8, 2026
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
            Corrections &amp; Updates Policy
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {PUBLICATION.name} is committed to prompt, transparent corrections whenever a verified
            error appears in our reporting, headlines, headlines/decks, dates, image credits, or data tables.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-slate-950 dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
              <span>1. Types of Post-Publication Edits</span>
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Minor Clarifications &amp; Typos:</strong>{' '}
                Typographical, formatting, or grammar fixes that do not change meaning or factual claims
                are corrected directly without a public notice.
              </li>
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Developing Story Updates:</strong>{' '}
                When official announcements, match results, market figures, or regulatory filings change
                after initial publication, we update the report body and refresh the visible{' '}
                <code className="rounded bg-slate-100 px-1 py-0.5 text-xs dark:bg-slate-800">dateModified</code>{' '}
                UTC timestamp.
              </li>
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Substantive Factual Corrections:</strong>{' '}
                If an error of fact (names, dates, quantities, quotes, attributions, or image credits)
                occurs, the error is corrected immediately and documented in a visible on-page Correction Log
                beneath the Quick Summary block.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0F1522]">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-slate-950 dark:text-white">
              <AlertCircle className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
              <span>2. How Readers Can Request a Correction</span>
            </h2>
            <p className="mt-3">
              Please email our Standards &amp; Corrections Desk with the article URL, the passage in
              question, and a primary documentary link or clarification:
            </p>
            <p className="mt-3 flex items-center gap-2 font-mono text-sm font-semibold text-slate-950 dark:text-white">
              <Mail className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
              <a
                href={`mailto:${PUBLICATION.correctionsEmail}`}
                className="text-[#B91C1C] hover:underline dark:text-[#F87171]"
              >
                {PUBLICATION.correctionsEmail}
              </a>
            </p>
            <p className="mt-3">
              Our editorial leadership reviews verified correction submissions within one business day.
              See also our{' '}
              <Link href="/editorial-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Editorial Policy
              </Link>{' '}
              and{' '}
              <Link href="/fact-checking-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Fact-Checking Policy
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
