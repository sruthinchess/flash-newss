import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, FileSearch } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildBreadcrumbJsonLd, buildHubMetadata, getSiteUrl } from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Fact-Checking Policy',
  description:
    'Learn how Flash Newss verifies statistics, primary documents, citations, authorship, and pre-publication quality standards.',
  canonicalPath: '/fact-checking-policy',
  keywords: ['fact-checking policy', 'source verification', 'Flash Newss standards'],
});

export default function FactCheckingPolicyPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Fact-Checking Policy', path: '/fact-checking-policy' },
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
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
            <FileSearch className="h-4 w-4" aria-hidden="true" />
            <span>Verification Methodology · Updated December 8, 2026</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
            Fact-Checking &amp; Verification Policy
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Before publication, every dispatch on {PUBLICATION.name} must pass primary-source
            verification and our multi-point editorial quality gate.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-slate-950 dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
              <span>1. Four-Stage Verification Workflow</span>
            </h2>
            <ol className="mt-3 list-decimal space-y-2.5 pl-5">
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Primary Documentation First:</strong>{' '}
                Claims involving earnings, regulatory rulings, box office totals, product specifications,
                or government notices are traced back to official filings, press releases, or primary league/agency disclosures.
              </li>
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Clear Labeling of Uncertainty:</strong>{' '}
                Developing reports, pre-release industry leaks, and expectations are explicitly labeled in the
                headline/deck and Verification Status badge so readers can separate confirmed announcements from analysis.
              </li>
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Pre-Publication Quality Gate &amp; Human Review:</strong>{' '}
                Every submission is screened across 11 automated checks—originality, factual hygiene, source citations,
                duplicate detection, copyright safety, AdSense policy compliance, SEO metadata, image resolution,
                link validity, author accountability, and readability—with uncertain drafts routed for human editor sign-off.
              </li>
              <li>
                <strong className="font-semibold text-slate-950 dark:text-white">Mandatory Source Attribution:</strong>{' '}
                Articles list cited source records directly on the page beneath the main body so readers can
                verify the documentary trail independently.
              </li>
            </ol>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0F1522]">
            <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
              2. Related Standards &amp; Reader Reporting
            </h2>
            <p className="mt-2">
              If any figure, quote, or citation appears inaccurate, notify{' '}
              <a
                href={`mailto:${PUBLICATION.correctionsEmail}`}
                className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
              >
                {PUBLICATION.correctionsEmail}
              </a>
              . Review our{' '}
              <Link href="/corrections-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Corrections Policy
              </Link>
              ,{' '}
              <Link href="/editorial-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Editorial Policy
              </Link>
              , and{' '}
              <Link href="/authors" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Newsroom Masthead
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
