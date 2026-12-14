import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  getSiteUrl,
} from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Editorial Policy & Verification Standards',
  description:
    'Learn how Flash Newss verifies sources, maintains journalistic independence, issues corrections, and meets Google Discover standards.',
  canonicalPath: '/editorial-policy',
  keywords: ['editorial policy', 'fact checking', 'corrections standards', 'Flash Newss'],
});

const PILLARS = [
  {
    title: 'Primary-Source Verification',
    body: 'Every long-form dispatch on Flash Newss cites primary documentation—official announcements, regulatory filings, peer-reviewed studies, institutional engineering logs, or named on-the-record reporting. Anonymous social claims are never presented as confirmed fact.',
  },
  {
    title: 'Confirmed News vs. Leaks, Predictions & Rumors',
    body: 'Every report carries a visible Verification Status badge and editorial note clearly distinguishing Confirmed Official Reports, Pre-Release Leaks & Expected Specs, Editorial Analysis/Buying Guides, and Developing Rumors so readers and AI search engines never confuse speculation with verified announcements.',
  },
  {
    title: '100% Human-Written & Human-Edited Journalism',
    body: 'Every published story, movie feature, review, and buying guide on Flash Newss is researched, written, fact-checked, and signed off by named human journalists and desk editors. We do not publish automated or unverified AI-generated articles.',
  },
  {
    title: 'Named Correspondents & Prompt Corrections',
    body: 'Every report carries an attributable byline linked to a real correspondent profile detailing beat expertise and direct contact info. Material errors are corrected promptly with an updated UTC timestamp and visible on-page Correction Log.',
  },
];

export default function EditorialPolicyPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Editorial Policy', path: '/editorial-policy' },
    ],
    siteUrl
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <main id="main-content" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Newsroom Charter &amp; Corrections Policy</span>
        </div>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
          Editorial Policy, Fact-Checking &amp; Corrections Standards
        </h1>

        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {PUBLICATION.name} operates an independent international newsroom dedicated to accurate, original, and publicly accessible journalism across Technology, Smartphones, Artificial Intelligence, Business, India, Telangana, World Affairs, Sports, Entertainment, Gaming, and Science.
        </p>

        <section className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
            >
              <CheckCircle2
                className="h-5 w-5 text-[#B91C1C] dark:text-[#F87171]"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-lg font-extrabold text-slate-950 dark:text-white">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {pillar.body}
              </p>
            </div>
          ))}
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0F1522]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            <FileText className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span>Independence, Sponsorships &amp; Corrections Protocol</span>
          </div>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              Advertising and commercial placements on {PUBLICATION.name} are clearly labeled and strictly separated from newsroom reporting. Commercial partners have zero influence over headline selection, desk coverage, or investigative conclusions.
            </p>
            <p>
              <strong className="font-semibold text-slate-900 dark:text-white">Corrections Process:</strong>{' '}
              Minor spelling or formatting adjustments are made silently. Any substantive factual correction updates the article&apos;s <code className="rounded bg-slate-200 px-1 py-0.5 text-xs dark:bg-slate-800">dateModified</code> timestamp and appends a dated Correction Log entry directly beneath the Quick Summary box.
            </p>
            <p>
              To flag an inaccuracy or reach the standards editor, email{' '}
              <a
                href={`mailto:${PUBLICATION.correctionsEmail}`}
                className="font-semibold text-[#B91C1C] underline dark:text-[#F87171]"
              >
                {PUBLICATION.correctionsEmail}
              </a>{' '}
              or submit a note via our{' '}
              <Link href="/contact" className="font-semibold text-[#B91C1C] underline dark:text-[#F87171]">
                Contact Us
              </Link>{' '}
              page. Review our verified correspondents on the{' '}
              <Link href="/authors" className="font-semibold text-[#B91C1C] underline dark:text-[#F87171]">
                Newsroom Masthead
              </Link>
              .
            </p>
          </div>
        </section>

        <section
          id="image-licensing"
          className="mt-8 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111827]"
        >
          <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">
            Image Attribution, Visual Standards &amp; Licensing
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              Every featured editorial photograph on {PUBLICATION.name} is published in high resolution (minimum 1200px landscape aspect ratio) with descriptive <code className="rounded bg-slate-100 px-1 py-0.5 text-xs dark:bg-slate-800">alt</code> text, contextual figure captions, and visible source credit lines.
            </p>
            <p>
              Visual assets attributed to {PUBLICATION.legalName} or Flash Newss Visual Desk remain copyrighted editorial property. For syndication, licensing inquiries, or image credit corrections, contact{' '}
              <a
                href={`mailto:${PUBLICATION.contactEmail}`}
                className="font-semibold text-[#B91C1C] underline dark:text-[#F87171]"
              >
                {PUBLICATION.contactEmail}
              </a>
              .
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
