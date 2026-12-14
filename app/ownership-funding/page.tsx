import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Building2, ShieldCheck } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildBreadcrumbJsonLd, buildHubMetadata, getSiteUrl } from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Ownership & Funding Disclosure',
  description:
    'Transparent disclosure of Flash Newss ownership, revenue model, advertising firewall, and independent editorial governance.',
  canonicalPath: '/ownership-funding',
  keywords: ['ownership and funding', 'Flash Newss Media Group', 'editorial independence'],
});

export default function OwnershipFundingPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Ownership & Funding', path: '/ownership-funding' },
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
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Publisher Transparency · Updated December 8, 2026</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
            Ownership &amp; Funding Disclosure
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            How {PUBLICATION.name} is published, financed, and structurally protected against commercial
            or external editorial interference.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
              1. Publication Ownership
            </h2>
            <p className="mt-2">
              {PUBLICATION.name} (<span className="font-mono text-xs">{siteUrl}</span>) is an
              independent digital news publication operating under the masthead{' '}
              <strong className="font-semibold text-slate-950 dark:text-white">
                {PUBLICATION.legalName}
              </strong>{' '}
              (established {PUBLICATION.foundedYear}).
            </p>
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              <strong className="font-semibold">Publisher Record Note:</strong> Legal entity
              incorporation numbers, jurisdiction filing references, and a verified registered street
              mailing address are intentionally omitted here until supplied directly by the publisher.
              Official inquiries can reach the newsroom desk at{' '}
              <a href={`mailto:${PUBLICATION.contactEmail}`} className="font-semibold underline">
                {PUBLICATION.contactEmail}
              </a>
              .
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
              2. Revenue &amp; Funding Model
            </h2>
            <p className="mt-2">
              All journalism on {PUBLICATION.name} is free to access without subscription paywalls.
              Operations are funded through automated programmatic display advertising via Google
              AdSense (Publisher ID <code className="text-xs">pub-8935639481468155</code>), publicly
              declared in{' '}
              <a href="/ads.txt" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                /ads.txt
              </a>
              .
            </p>
            <p className="mt-2">
              We do not publish undisclosed paid-for articles, stealth native advertising, or pay-for-play
              rankings. Any future commercial sponsorship will carry an explicit &ldquo;Sponsored&rdquo;
              or &ldquo;Paid Content&rdquo; label.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0F1522]">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-slate-950 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
              <span>3. Editorial Firewall</span>
            </h2>
            <p className="mt-2">
              Advertising buyers and ad networks have zero authority over story selection, product or
              movie coverage, headlines, corrections, or beat assignments. Read our{' '}
              <Link href="/editorial-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Editorial Policy
              </Link>
              ,{' '}
              <Link href="/fact-checking-policy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Fact-Checking Policy
              </Link>
              , and{' '}
              <Link href="/disclaimer" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
                Disclaimer &amp; Ads Disclosure
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
