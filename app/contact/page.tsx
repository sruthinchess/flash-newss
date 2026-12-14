import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Mail, MapPin } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import {
  buildBreadcrumbJsonLd,
  buildHubMetadata,
  getSiteUrl,
} from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'Contact Flash Newss',
  description:
    'Reach the Flash Newss editorial newsroom, corrections desk, and regional reporting bureaus across Hyderabad, Singapore, London, and New York.',
  canonicalPath: '/contact',
  keywords: ['contact Flash Newss', 'corrections desk', 'newsroom bureaus'],
});

export default function ContactPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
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
        <h1 className="font-serif text-4xl font-bold text-slate-950 sm:text-5xl dark:text-white">
          Contact {PUBLICATION.name}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Direct newsroom contacts for editorial tips, factual corrections, syndication inquiries,
          advertising partnerships, and reader feedback.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Editorial & Breaking Desk</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Send verified press materials, research embargoes, and general newsroom inquiries to our
            central wire desk:
          </p>
          <p className="mt-3 font-mono text-sm font-medium text-slate-950 dark:text-white">
            <a href={`mailto:${PUBLICATION.contactEmail}`} className="hover:text-[#C8102E] hover:underline">
              {PUBLICATION.contactEmail}
            </a>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C8102E]">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Corrections & Reader Feedback</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            If you spot a factual error or outdated figure in any article, notify our editors for
            prompt review and transparent timestamped correction:
          </p>
          <p className="mt-3 font-mono text-sm font-medium text-slate-950 dark:text-white">
            <a
              href={`mailto:${PUBLICATION.correctionsEmail}`}
              className="hover:text-[#C8102E] hover:underline"
            >
              {PUBLICATION.correctionsEmail}
            </a>
          </p>
        </div>
      </div>

      <section className="mt-10 border-t border-slate-200 pt-8 dark:border-slate-800">
        <h2 className="font-serif text-2xl font-bold text-slate-950 dark:text-white">
          Regional Coverage Desks
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {PUBLICATION.name} operates digitally across distributed editorial desks. Direct verified
          electronic correspondence to our editorial and corrections addresses above.
        </p>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { city: 'Hyderabad Desk', focus: 'Telangana, Indian Tech & GCCs' },
            { city: 'Singapore Desk', focus: 'APAC Markets & Semiconductors' },
            { city: 'London Desk', focus: 'Europe, World Affairs & Football' },
            { city: 'New York Desk', focus: 'US Tech, AI & Capital Markets' },
          ].map((bureau) => (
            <div
              key={bureau.city}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#0F1522]"
            >
              <p className="flex items-center gap-1.5 font-serif text-base font-bold text-slate-950 dark:text-white">
                <MapPin className="h-4 w-4 text-[#C8102E]" aria-hidden="true" />
                <span>{bureau.city}</span>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {bureau.focus}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
          <strong className="font-semibold">Publisher Address Verification Note:</strong> Physical
          corporate mailing street addresses and telephone lines are withheld pending direct
          verification from the legal publisher. Please confirm corporate mailing details before
          formal commercial registration.
        </p>
      </section>
    </main>
  );
}
