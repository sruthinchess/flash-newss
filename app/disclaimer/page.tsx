import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildHubMetadata } from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Disclaimer & Advertising Disclosure',
  description:
    'Editorial disclaimer, information accuracy standards, third-party advertising transparency, and Google AdSense disclosures for Flash Newss.',
  canonicalPath: '/disclaimer',
  keywords: ['Flash Newss disclaimer', 'advertising disclosure', 'Google AdSense'],
});

export default function DisclaimerPage() {
  return (
    <main id="main-content" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#C8102E] dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Front Page</span>
      </Link>

      <header className="mt-6 border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">Effective December 6, 2026</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
          Disclaimer &amp; Advertising Disclosure
        </h1>
      </header>

      <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            1. General Information &amp; News Verification
          </h2>
          <p>
            All articles, data tables, and analytical reports published on {PUBLICATION.name} are
            prepared in good faith for general informational and journalistic purposes. While our
            newsroom desks review official filings, institutional briefs, and named primary sources
            prior to publication, {PUBLICATION.legalName} makes no warranties regarding real-time
            completeness as fast-moving breaking developments evolve.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            2. Not Financial, Legal, or Medical Advice
          </h2>
          <p>
            Coverage across markets, monetary policy, cybersecurity vulnerabilities, or clinical
            biotech trials does not constitute personalized investment, legal, tax, or medical
            counsel. Readers should consult licensed professionals before acting on market or
            healthcare reporting.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            3. Google AdSense &amp; Third-Party Advertising Disclosure
          </h2>
          <p>
            To keep independent global journalism free for readers, {PUBLICATION.name} displays
            third-party advertisements served via Google AdSense (Publisher Account{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
              pub-8935639481468155
            </code>
            ). Authorized advertising sellers are listed publicly in our{' '}
            <a href="/ads.txt" className="font-semibold text-[#C8102E] hover:underline">
              ads.txt
            </a>{' '}
            record. Editorial coverage is strictly separated from automated ad delivery; advertisers do
            not influence newsroom headlines, rankings, or investigative reporting.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            4. External Links &amp; Reader Consent
          </h2>
          <p>
            Articles may reference external primary sources, official registries, or partner
            publications. {PUBLICATION.name} is not responsible for the privacy practices or content
            of external third-party domains. Review our{' '}
            <Link href="/privacy" className="font-semibold text-[#C8102E] hover:underline">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/terms" className="font-semibold text-[#C8102E] hover:underline">
              Terms and Conditions
            </Link>{' '}
            for cookie opt-out tools and reader rights.
          </p>
        </section>
      </div>
    </main>
  );
}
