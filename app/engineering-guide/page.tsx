import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CheckCircle2,
  Code2,
  Cpu,
  FileCode2,
  Gauge,
  Image as ImageIcon,
  Layers,
  Server,
  Sparkles,
} from 'lucide-react';
import { ARTICLES, getAuthorBySlug, PUBLICATION } from '@/lib/news-data';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildHubMetadata,
  buildNewsArticleJsonLd,
  getSiteUrl,
} from '@/lib/discover';

export const metadata: Metadata = buildHubMetadata({
  title: 'PageSpeed 100 & Google Discover JSON-LD Schema Guide',
  description:
    'Technical architecture guide and production code for achieving a Google PageSpeed 100 score and Google Discover Top Stories JSON-LD schema.',
  canonicalPath: '/engineering-guide',
  keywords: ['PageSpeed 100', 'Google Discover JSON-LD', 'NewsArticle schema'],
});

export default function EngineeringGuidePage() {
  const siteUrl = getSiteUrl();
  const sampleArticle = ARTICLES[0];
  const sampleAuthor = getAuthorBySlug(sampleArticle.authorSlug);
  const liveNewsArticleSchema = buildNewsArticleJsonLd(
    sampleArticle,
    sampleAuthor,
    siteUrl
  );
  const liveBreadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      {
        name: 'Telangana News',
        path: `/category/${sampleArticle.category}`,
      },
      { name: sampleArticle.title, path: `/article/${sampleArticle.slug}` },
    ],
    siteUrl
  );
  const liveFaqSchema = sampleArticle.faqs?.length
    ? buildFaqJsonLd(sampleArticle.faqs)
    : null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#C8102E] dark:bg-red-950/50 dark:text-[#F87171]">
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Platform Architecture & SEO Specification</span>
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl dark:text-white">
          Google PageSpeed 100 &amp; Discover JSON-LD Engineering Guide
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          How {PUBLICATION.name} engineers sub-second Largest Contentful Paint (LCP), zero Cumulative Layout Shift (CLS), adaptive media lazy-loading, CSS/JS minification, and dual-typed{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-900 dark:bg-slate-800 dark:text-slate-100">
            [&quot;NewsArticle&quot;, &quot;Article&quot;]
          </code>{' '}
          structured data for Google Discover and the Top Stories carousel.
        </p>
      </div>

      {/* Core Web Vitals Target Scorecard */}
      <section aria-labelledby="cwv-heading" className="mt-10">
        <h2
          id="cwv-heading"
          className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
        >
          1. Core Web Vitals &amp; Google PageSpeed Insights Targets
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              metric: 'LCP < 1.2s',
              title: 'Largest Contentful Paint',
              detail:
                'Hero image uses priority={true}, fetchPriority="high", AVIF/WebP negotiation, and responsive sizes.',
            },
            {
              metric: 'CLS = 0.00',
              title: 'Cumulative Layout Shift',
              detail:
                'Every photo container reserves an explicit 16:9 aspect ratio with intrinsic width/height and SVG blurDataURL.',
            },
            {
              metric: 'INP < 50ms',
              title: 'Interaction to Next Paint',
              detail:
                'Zero blocking third-party scripts, tree-shaken icon imports, and passive scroll progress listeners.',
            },
            {
              metric: 'TTFB < 150ms',
              title: 'Time to First Byte',
              detail:
                'Brotli/Gzip compression, immutable 1-year static asset caching, and edge-ready ISR revalidation.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-[#111827]"
            >
              <span className="font-mono text-xl font-bold text-[#C8102E] dark:text-[#F87171]">
                {card.metric}
              </span>
              <h3 className="mt-1 font-serif text-base font-bold text-slate-950 dark:text-white">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {card.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Part 1: Image & Video Lazy Loading + AVIF/WebP */}
      <section aria-labelledby="lazy-media-heading" className="mt-12 space-y-6">
        <div className="flex items-center gap-2.5">
          <ImageIcon className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
          <h2
            id="lazy-media-heading"
            className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
          >
            2. Image Optimization, AVIF/WebP Conversion &amp; Below-the-Fold Lazy Loading
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          On a media-rich news homepage, images account for over 75% of initial byte weight. Separating the single above-the-fold LCP lead image (<code className="font-mono text-xs">loading=&quot;eager&quot;</code>, <code className="font-mono text-xs">fetchPriority=&quot;high&quot;</code>) from all below-the-fold card thumbnails (<code className="font-mono text-xs">loading=&quot;lazy&quot;</code>, <code className="font-mono text-xs">decoding=&quot;async&quot;</code>) eliminates network contention during the critical rendering path.
        </p>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs font-mono text-slate-400">
            <span>components/EditorialImage.tsx — Eager LCP vs. Lazy Below-the-Fold Media</span>
            <span className="text-emerald-400">Active Implementation</span>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
            <code>{`export function EditorialImage({
  src,
  alt,
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  aspectClass = 'aspect-[16/9]',
  quality = 80,
}: EditorialImageProps) {
  return (
    <div className={\`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800 \${aspectClass}\`}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        quality={quality}
        placeholder="blur"
        blurDataURL={EDITORIAL_BLUR_DATA_URL}
        sizes={sizes}
        className="object-cover"
      />
    </div>
  );
}`}</code>
          </pre>
        </div>
      </section>

      {/* Part 2: Minifying CSS/JS & Server Response Times */}
      <section aria-labelledby="server-perf-heading" className="mt-12 space-y-6">
        <div className="flex items-center gap-2.5">
          <Server className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
          <h2
            id="server-perf-heading"
            className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
          >
            3. CSS/JS Minification, Tree-Shaking &amp; Server Response Time (TTFB)
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Next.js 15 SWC compilation automatically minifies JavaScript and CSS bundles, while{' '}
          <code className="font-mono text-xs">experimental.optimizePackageImports</code> rewrites barrel imports into direct module paths so zero unused icon or animation code is shipped to the browser. Immutable <code className="font-mono text-xs">Cache-Control</code> headers and <code className="font-mono text-xs">max-image-preview:large</code> robot directives are injected at the server edge.
        </p>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs font-mono text-slate-400">
            <span>next.config.ts — Compression, Package Tree-Shaking &amp; Edge Caching</span>
            <span className="text-emerald-400">Active Implementation</span>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
            <code>{`const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 78, 84],
    deviceSizes: [390, 640, 768, 1024, 1280, 1440, 1920],
    imageSizes: [120, 240, 360, 480, 640],
    minimumCacheTTL: 31536000,
  },
  async headers() {
    return [
      {
        source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};`}</code>
          </pre>
        </div>
      </section>

      {/* Part 3: Google Discover & Top Stories JSON-LD Schema */}
      <section aria-labelledby="jsonld-heading" className="mt-12 space-y-6">
        <div className="flex items-center gap-2.5">
          <FileCode2 className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
          <h2
            id="jsonld-heading"
            className="font-serif text-2xl font-bold text-slate-950 dark:text-white"
          >
            4. JSON-LD Schema Markup Guide for Google Discover &amp; Top Stories
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          To maximize eligibility for both Google Search’s <strong>Top Stories Carousel</strong> and <strong>Google Discover</strong> feeds, every article page emits a dual-typed <code className="font-mono text-xs">[&quot;NewsArticle&quot;, &quot;Article&quot;]</code> schema graph combined with <code className="font-mono text-xs">BreadcrumbList</code> and <code className="font-mono text-xs">FAQPage</code> entities.
        </p>

        {/* Checklist Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Schema Property</th>
                <th className="px-4 py-3">Google Discover &amp; Top Stories Requirement</th>
                <th className="px-4 py-3">Flash Newss Implementation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-[#111827]">
              {[
                [
                  '@type',
                  'Must declare NewsArticle or Article',
                  '["NewsArticle", "Article"] dual-type array',
                ],
                [
                  'headline',
                  'Non-clickbait title <= 110 characters',
                  'Validated 58–105 char broadsheet headline',
                ],
                [
                  'image',
                  'At least 1200px wide + max-image-preview:large',
                  'ImageObject with width >= 1200, representativeOfPage: true',
                ],
                [
                  'datePublished / dateModified',
                  'Strict ISO-8601 UTC timestamps with timezone',
                  'ISO-8601 timestamps synced with visible <time> tags',
                ],
                [
                  'author',
                  'Named Person entity with jobTitle, url, and sameAs',
                  'Verified correspondent profile URL + expertise credentials',
                ],
                [
                  'publisher',
                  'NewsMediaOrganization with logo ImageObject & editorial policy',
                  'Includes publishingPrinciples -> /editorial-policy',
                ],
                [
                  'isAccessibleForFree',
                  'Required boolean indicating paywall status for Discover',
                  'Explicit boolean true on article and every WebPageElement',
                ],
                [
                  'hasPart & isPartOf',
                  'Structural section decomposition and parent CollectionPage',
                  'hasPart WebPageElement[] + isPartOf Category & WebSite',
                ],
              ].map(([prop, req, impl]) => (
                <tr key={prop}>
                  <td className="px-4 py-3 font-mono font-semibold text-[#C8102E] dark:text-[#F87171]">
                    {prop}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{req}</td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{impl}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live Generated JSON-LD Payload */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs font-mono text-slate-400">
            <span>
              Live Generated NewsArticle + Article JSON-LD ({sampleArticle.slug})
            </span>
            <Link
              href={`/article/${sampleArticle.slug}`}
              className="text-[#F87171] hover:underline"
            >
              Inspect Live Article →
            </Link>
          </div>
          <pre className="max-h-[480px] overflow-auto p-4 font-mono text-xs leading-relaxed">
            <code>
              {JSON.stringify(
                {
                  newsArticle: liveNewsArticleSchema,
                  breadcrumb: liveBreadcrumbSchema,
                  ...(liveFaqSchema ? { faqPage: liveFaqSchema } : {}),
                },
                null,
                2
              )}
            </code>
          </pre>
        </div>
      </section>
    </main>
  );
}
