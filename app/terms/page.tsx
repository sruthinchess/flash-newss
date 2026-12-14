import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildHubMetadata } from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Terms and Conditions',
  description:
    'Terms governing access to Flash Newss articles, RSS and Atom syndication feeds, editorial photography, and advertising standards.',
  canonicalPath: '/terms',
  keywords: ['Flash Newss terms', 'syndication feeds', 'editorial licensing'],
});

export default function TermsPage() {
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
        <p className="text-xs text-slate-500 dark:text-slate-400">Updated December 8, 2026</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
          Terms and Conditions
        </h1>
      </header>

      <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            1. Editorial Content & Intellectual Property
          </h2>
          <p>
            All original reporting, headline copy, data tables, and editorial photography published
            on {PUBLICATION.name} are owned by or licensed to {PUBLICATION.legalName}. Readers may
            share direct article links and brief attributed excerpts for non-commercial commentary.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            2. Syndication Feeds
          </h2>
          <p>
            Our RSS 2.0 and Atom feeds are provided for personal news readers, search indexing, and
            authorized discovery platforms with canonical attribution back to {PUBLICATION.name}.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            3. Informational Purpose
          </h2>
          <p>
            Reporting on markets, medicine, and technology is provided for general informational
            purposes and does not constitute personalized financial, legal, or medical advice.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            4. Advertising &amp; Editorial Independence
          </h2>
          <p>
            {PUBLICATION.name} supports free public access to journalism through authorized display
            advertising, including Google AdSense, governed by our{' '}
            <a href="/ads.txt" className="font-semibold text-[#C8102E] hover:underline">
              ads.txt
            </a>{' '}
            authorization file and{' '}
            <Link href="/privacy" className="font-semibold text-[#C8102E] hover:underline">
              Privacy Policy
            </Link>
            . Advertising placements are strictly separated from editorial newsroom judgment.
          </p>
        </section>
      </div>
    </main>
  );
}
