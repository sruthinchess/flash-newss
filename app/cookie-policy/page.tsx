import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Cookie } from 'lucide-react';
import { PUBLICATION } from '@/lib/news-data';
import { buildBreadcrumbJsonLd, buildHubMetadata, getSiteUrl } from '@/lib/discover';
import { ManageCookiesButton } from '@/components/CookieConsentNotice';

export const metadata: Metadata = buildHubMetadata({
  title: 'Cookie Policy',
  description:
    'Detailed disclosure of essential browser storage, optional analytics, Google AdSense cookies, and GDPR/UK GDPR consent controls on Flash Newss.',
  canonicalPath: '/cookie-policy',
  keywords: ['cookie policy', 'Google Consent Mode v2', 'GDPR cookies', 'Flash Newss'],
});

export default function CookiePolicyPage() {
  const siteUrl = getSiteUrl();
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: 'Cookie Policy', path: '/cookie-policy' },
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
            <Cookie className="h-4 w-4" aria-hidden="true" />
            <span>Privacy &amp; Consent Controls · Updated December 8, 2026</span>
          </div>
          <h1 className="mt-2 font-serif text-4xl font-bold text-slate-950 dark:text-white">
            Cookie &amp; Browser Storage Policy
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            This policy explains how {PUBLICATION.name} uses browser storage, Google Consent Mode v2,
            measurement technologies, and Google AdSense advertising cookies.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-sm leading-[1.8] text-slate-700 dark:text-slate-300">
          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#0F1522]">
            <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
              Your Privacy Controls (EEA / UK GDPR &amp; Global)
            </h2>
            <p className="mt-2">
              Optional analytics and advertising storage (<code className="text-xs">analytics_storage</code>,{' '}
              <code className="text-xs">ad_storage</code>, <code className="text-xs">ad_user_data</code>, and{' '}
              <code className="text-xs">ad_personalization</code>) default to <strong>denied</strong> until
              you make an explicit choice. You may change or withdraw your consent at any time:
            </p>
            <div className="mt-4">
              <ManageCookiesButton />
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="font-serif text-xl font-bold text-slate-950 dark:text-white">
                Storage &amp; Cookie Categories
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <div className="p-5">
                <h3 className="font-semibold text-slate-950 dark:text-white">
                  1. Strictly Necessary Local Storage (Always Active)
                </h3>
                <p className="mt-1">
                  Keys such as <code className="text-xs">flash_newss_theme_v1</code>,{' '}
                  <code className="text-xs">flash_newss_saved_slugs</code>, and{' '}
                  <code className="text-xs">flash_newss_ad_consent_v2</code> store your dark/light mode,
                  bookmarks, and recorded consent choice strictly in your browser. Administrator sessions
                  also use an <code className="text-xs">HttpOnly</code> cookie strictly on protected editorial tools.
                </p>
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-slate-950 dark:text-white">
                  2. Analytics &amp; Performance Measurement (Consent Required)
                </h3>
                <p className="mt-1">
                  When Google Analytics is configured and you opt in to Analytics Storage, anonymized
                  readership and page-speed metrics are collected to measure article helpfulness and Core Web Vitals.
                </p>
              </div>
              <div className="p-5">
                <h3 className="font-semibold text-slate-950 dark:text-white">
                  3. Google AdSense &amp; Advertising Cookies (Consent Controlled)
                </h3>
                <p className="mt-1">
                  When advertising consent is granted, Google AdSense (<code className="text-xs">pub-8935639481468155</code>)
                  may set cookies such as <code className="text-xs">IDE</code> or <code className="text-xs">__gads</code> for
                  frequency capping, fraud prevention, and relevant ad delivery. When denied, {PUBLICATION.name} flags
                  requests for non-personalized, consent-safe delivery with redacted ad identifiers.
                </p>
              </div>
            </div>
          </section>

          <p>
            Review our{' '}
            <Link href="/privacy" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/disclaimer" className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]">
              Advertising Disclosure
            </Link>{' '}
            for additional details.
          </p>
        </div>
      </main>
    </>
  );
}
