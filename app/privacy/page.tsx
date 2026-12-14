import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildHubMetadata } from '@/lib/discover';
import { ManageCookiesButton } from '@/components/CookieConsentNotice';

export const metadata: Metadata = buildHubMetadata({
  title: 'Privacy Policy',
  description:
    'How Flash Newss handles browser privacy, local reading preferences, Google AdSense advertising cookies, and GDPR/CCPA reader rights.',
  canonicalPath: '/privacy',
  keywords: ['Flash Newss privacy policy', 'reader privacy', 'Google AdSense cookies'],
});

export default function PrivacyPage() {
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
          Privacy Policy &amp; Cookie Notice
        </h1>
      </header>

      <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            1. Zero-Account Reading &amp; Minimal Data Collection
          </h2>
          <p>
            Reading news dispatches, explainers, and interactive features on {PUBLICATION.name}{' '}
            requires no account registration, login credentials, or personal profile. {PUBLICATION.legalName}{' '}
            does not collect, sell, rent, or broker personal reader contact lists to third-party data
            brokers. If you contact our newsroom or corrections desk directly via email, your
            message and return address are used strictly to evaluate editorial feedback or issue
            factual corrections.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            2. Local Browser Storage &amp; Preferences
          </h2>
          <p>
            To deliver fast page loads and remember your reading settings between visits,{' '}
            {PUBLICATION.name} stores lightweight preferences strictly inside your own browser&apos;s{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
              localStorage
            </code>
            —specifically your light/dark appearance choice, bookmarked reading list, and cookie
            consent selection. You may clear this local storage at any time through your browser
            privacy settings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            3. Google AdSense, DoubleClick Cookies &amp; Advertising Partners
          </h2>
          <p>
            To keep {PUBLICATION.name} journalism freely accessible worldwide without paywalls, we
            partner with Google AdSense (Publisher ID:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">
              pub-8935639481468155
            </code>
            ). Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s
            prior visits to this website or other websites across the internet. Google&apos;s use of
            advertising cookies enables it and its partners to serve relevant advertisements and
            measure ad frequency and viewability.
          </p>
          <p>
            Readers in the European Economic Area (EEA), the United Kingdom, Switzerland, and U.S.
            privacy jurisdictions may choose between personalized advertising and essential/non-personalized
            delivery at any time:
          </p>
          <div className="pt-1">
            <ManageCookiesButton />
          </div>
          <p>
            You may also opt out of personalized advertising globally by visiting{' '}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#C8102E] hover:underline"
            >
              Google Ads Settings
            </a>{' '}
            or reviewing third-party vendor choices at{' '}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#C8102E] hover:underline"
            >
              www.aboutads.info
            </a>
            . Authorized digital sellers are publicly verifiable via our{' '}
            <a href="/ads.txt" className="font-semibold text-[#C8102E] hover:underline">
              ads.txt
            </a>{' '}
            declaration.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            4. Standard Server Logs &amp; Security
          </h2>
          <p>
            Like standard web publishers, our hosting infrastructure processes transient HTTP request
            metadata (such as requested path, browser user agent, and edge cache status) briefly to
            mitigate automated abuse, serve cached assets efficiently, and maintain uptime. Logs are
            not used to build individual behavioral profiles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
            5. GDPR, CCPA &amp; Privacy Contact
          </h2>
          <p>
            Questions regarding EEA/UK GDPR rights, California CCPA/CPRA privacy disclosures, cookie
            controls, or editorial data inquiries may be directed to{' '}
            <a
              href={`mailto:${PUBLICATION.contactEmail}`}
              className="font-semibold text-[#C8102E] hover:underline"
            >
              {PUBLICATION.contactEmail}
            </a>{' '}
            or via our{' '}
            <Link href="/contact" className="font-semibold text-[#C8102E] hover:underline">
              Contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
