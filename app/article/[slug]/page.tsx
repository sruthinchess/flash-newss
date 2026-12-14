import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Hash,
  Rss,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getAuthorBySlug,
  getCategoryBySlug,
  PUBLICATION,
} from '@/lib/news-data';
import {
  getAllArticles,
  getLiveArticleBySlug,
  getLiveRelatedArticles,
} from '@/lib/article-store';
import {
  formatTagDisplayName,
  resolveArticleSubcategory,
  slugifyTag,
} from '@/lib/taxonomy';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildNewsArticleJsonLd,
  buildSeoMetaDescription,
  formatEditorialDate,
  formatEditorialTimestamp,
  getSiteUrl,
  selectDiscoverRecommendedArticles,
} from '@/lib/discover';
import {
  buildAnswerFirstSummary,
  classifyArticleVerificationStatus,
  suggestInternalLinks,
} from '@/lib/editorial-intel';
import {
  analyzeArticleKeywords,
  buildOptimizedSeoTitle,
} from '@/lib/seo-engine';
import { EditorialImage } from '@/components/EditorialImage';
import {
  ArticleBottomShareBar,
  ArticleToolbar,
  ReadingProgressBar,
} from '@/components/ArticleActions';
import { AdaptiveVideoBriefing } from '@/components/AdaptiveVideoBriefing';
import { AdSenseUnit } from '@/components/AdSenseUnit';
import { DiscoverFollowCard } from '@/components/DiscoverFollowCard';
import { ArticleHistoryTracker } from '@/components/DistractionFreeReader';
import {
  buildDuplicatePrefixSet,
  filterApprovedArticlesForIndexing,
  resolveArticleEffectiveStatus,
} from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const dynamicParams = true;
export const revalidate = 86400;

export function generateStaticParams() {
  return getAllArticles().map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getLiveArticleBySlug(slug);
  if (!article) return { title: 'Report Not Found' };

  const author = getAuthorBySlug(article.authorSlug);
  const category = getCategoryBySlug(article.category);
  const siteUrl = getSiteUrl();
  const canonicalPath = `/article/${article.slug}`;
  const fullImageUrl = article.image.url.startsWith('http')
    ? article.image.url
    : `${siteUrl}${article.image.url}`;
  const seoDescription = buildSeoMetaDescription(
    article.deck,
    article.keyTakeaways[0]
  );
  const seoTitle = buildOptimizedSeoTitle(article, category?.name);
  const keywordProfile = analyzeArticleKeywords(article, category?.name);
  const canonicalUrl = `${siteUrl}${canonicalPath}`;
  const allArticles = getAllArticles();
  const duplicateStems = buildDuplicatePrefixSet(allArticles);
  const override = getQualityReviewStore().getOverride(article.slug);
  const gateStatus = resolveArticleEffectiveStatus(
    article,
    duplicateStems,
    override?.decision ?? null
  );

  return {
    title: seoTitle,
    description: seoDescription,
    keywords: keywordProfile.allKeywords,
    category: category?.name ?? article.category,
    authors: author ? [{ name: author.name, url: `${siteUrl}/authors/${author.slug}` }] : [],
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: canonicalUrl,
        'en-US': canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    robots: gateStatus.indexable
      ? {
          index: true,
          follow: true,
          nocache: false,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : {
          index: false,
          follow: true,
          googleBot: {
            index: false,
            follow: true,
          },
        },
    openGraph: {
      type: 'article',
      siteName: PUBLICATION.name,
      locale: 'en_US',
      url: `${siteUrl}${canonicalPath}`,
      title: article.title,
      description: seoDescription,
      publishedTime: article.datePublished,
      modifiedTime: article.dateModified,
      section: category?.name ?? article.category,
      tags: article.tags,
      authors: author ? [author.name] : [],
      images: [
        {
          url: fullImageUrl,
          secureUrl: fullImageUrl,
          type: fullImageUrl.endsWith('.png')
            ? 'image/png'
            : fullImageUrl.endsWith('.webp')
              ? 'image/webp'
              : 'image/jpeg',
          width: article.image.width,
          height: article.image.height,
          alt: article.image.alt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: seoDescription,
      images: [
        {
          url: fullImageUrl,
          alt: article.image.alt,
          width: article.image.width,
          height: article.image.height,
        },
      ],
    },
    other: {
      'news_keywords': article.tags.map(formatTagDisplayName).join(', '),
      'og:updated_time': article.dateModified,
      'article:published_time': article.datePublished,
      'article:modified_time': article.dateModified,
      'article:section': category?.name ?? article.category,
      ...(article.trendingTopic ? { 'twitter:label1': 'Topic', 'twitter:data1': article.trendingTopic } : {}),
      'twitter:label2': 'Reading time',
      'twitter:data2': `${article.readTimeMinutes} min read`,
      ...(author ? { 'article:author': author.name } : {}),
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getLiveArticleBySlug(slug);
  if (!article) notFound();

  const author = getAuthorBySlug(article.authorSlug);
  const category = getCategoryBySlug(article.category);
  const subcategory = resolveArticleSubcategory(article);
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/article/${article.slug}`;

  const allArticles = getAllArticles();
  const related = getLiveRelatedArticles(article, 6);
  const relatedSlugs = new Set([article.slug, ...related.map((r) => r.slug)]);
  const recommended = selectDiscoverRecommendedArticles(
    article,
    allArticles,
    relatedSlugs,
    4
  );
  const usedSlugs = new Set([...relatedSlugs, ...recommended.map((r) => r.slug)]);
  const discoverTrending = allArticles
    .filter((a) => !usedSlugs.has(a.slug) && a.category !== article.category)
    .slice(0, 4);
  const contextualLinks = suggestInternalLinks(
    `${article.title} ${article.deck} ${article.tags.join(' ')}`,
    article.category,
    allArticles,
    article.slug,
    3
  );

  const newsArticleSchema = buildNewsArticleJsonLd(article, author, siteUrl);
  const verificationMeta = classifyArticleVerificationStatus(article);
  const duplicateStems = buildDuplicatePrefixSet(allArticles);
  const override = getQualityReviewStore().getOverride(article.slug);
  const gateStatus = resolveArticleEffectiveStatus(
    article,
    duplicateStems,
    override?.decision ?? null
  );
  const answerSummary = buildAnswerFirstSummary(article);
  const faqSchema = article.faqs?.length ? buildFaqJsonLd(article.faqs) : null;
  const breadcrumbSchema = buildBreadcrumbJsonLd(
    [
      { name: 'Home', path: '/' },
      { name: category?.name ?? article.category, path: `/category/${article.category}` },
      {
        name: subcategory.name,
        path: `/category/${article.category}/${subcategory.slug}`,
      },
      { name: article.title, path: `/article/${article.slug}` },
    ],
    siteUrl
  );

  const tocSections = article.sections
    .map((sec, idx) => (sec.heading ? { id: `section-${idx}`, heading: sec.heading } : null))
    .filter((item): item is { id: string; heading: string } => item !== null);

  const fullHeroImageUrl = article.image.url.startsWith('http')
    ? article.image.url
    : `${siteUrl}${article.image.url}`;
  const heroImageMime = fullHeroImageUrl.endsWith('.png')
    ? 'image/png'
    : fullHeroImageUrl.endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';

  return (
    <>
      <link rel="preload" as="image" href={article.image.url} fetchPriority="high" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(newsArticleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <main id="main-content" className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-8 lg:px-8">
        <ReadingProgressBar />
        {/* Hierarchical Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-600 sm:mb-6 dark:text-slate-300"
        >
          <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link
            href={`/category/${article.category}`}
            className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
          >
            {category?.name ?? article.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link
            href={`/category/${article.category}/${subcategory.slug}`}
            className="hover:text-slate-950 dark:hover:text-white"
          >
            {subcategory.name}
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Primary Article Reading Column */}
          <article className="lg:col-span-8">
            <header>
              <h1 className="article-headline text-[26px] font-extrabold leading-[1.18] tracking-tight text-slate-950 sm:text-4xl lg:text-[42px] dark:text-white">
                {article.title}
              </h1>

              <p className="article-deck mt-2.5 text-[15px] leading-relaxed text-slate-600 sm:mt-4 sm:text-xl dark:text-slate-300">
                {article.deck}
              </p>

              {/* Author & Dates + Toolbar */}
              <div className="mt-4 flex flex-col gap-3 border-y border-slate-200 py-3 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-4 dark:border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">By</span>
                    {author ? (
                      <Link
                        href={`/authors/${author.slug}`}
                        rel="author"
                        className="font-semibold text-slate-950 hover:text-[#C8102E] hover:underline dark:text-white dark:hover:text-[#F87171]"
                      >
                        {author.name}
                      </Link>
                    ) : (
                      <span className="font-semibold text-slate-950 dark:text-white">
                        Flash Newss Desk
                      </span>
                    )}
                    {author && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {author.role}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Published:{' '}
                      <time dateTime={article.datePublished}>
                        {formatEditorialTimestamp(article.datePublished)}
                      </time>
                    </span>
                    {article.dateModified !== article.datePublished && (
                      <span>
                        Updated:{' '}
                        <time dateTime={article.dateModified}>
                          {formatEditorialTimestamp(article.dateModified)}
                        </time>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {article.readTimeMinutes} min read
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ArticleHistoryTracker
                    slug={article.slug}
                    title={article.title}
                    category={article.category}
                  />
                  <ArticleToolbar
                    slug={article.slug}
                    title={article.title}
                    canonicalUrl={canonicalUrl}
                  />
                </div>
              </div>
            </header>

            {/* Lead Featured Editorial Image */}
            <figure
              itemScope
              itemType="https://schema.org/ImageObject"
              aria-label={article.image.caption}
              className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:mt-7 dark:border-slate-800 dark:bg-slate-900"
            >
              <meta itemProp="url" content={fullHeroImageUrl} />
              <meta itemProp="contentUrl" content={fullHeroImageUrl} />
              <meta itemProp="encodingFormat" content={heroImageMime} />
              <meta itemProp="representativeOfPage" content="true" />
              <meta itemProp="license" content={`${siteUrl}/terms`} />
              <meta
                itemProp="acquireLicensePage"
                content={`${siteUrl}/editorial-policy#image-licensing`}
              />
              <meta itemProp="width" content={String(article.image.width)} />
              <meta itemProp="height" content={String(article.image.height)} />
              <EditorialImage
                src={article.image.url}
                alt={article.image.alt}
                priority
                quality={82}
                sizes="(max-width: 640px) calc(100vw - 28px), (max-width: 1024px) calc(100vw - 48px), 800px"
              />
              <figcaption className="flex flex-col justify-between gap-1 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center dark:text-slate-300">
                <span itemProp="caption">{article.image.caption}</span>
                <span
                  itemProp="creditText"
                  className="shrink-0 font-medium text-slate-600 dark:text-slate-300"
                >
                  {article.image.credit}
                </span>
              </figcaption>
            </figure>

            {/* Optional Adaptive Video Briefing */}
            {article.videoBriefing && (
              <AdaptiveVideoBriefing briefing={article.videoBriefing} />
            )}

            {/* Answer-First Factual Summary & Verification Context (AEO / GEO Accessible Without JS) */}
            <section
              aria-label="Quick answer summary"
              className="article-answer-summary mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 dark:text-slate-100">
                  Quick Summary
                </h2>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {verificationMeta.label}
                </span>
              </div>
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-200">
                {answerSummary}
              </p>
              <p className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <strong className="font-semibold text-slate-800 dark:text-slate-200">
                  Editorial Note:
                </strong>{' '}
                {verificationMeta.disclaimer}
              </p>
              {article.corrections && article.corrections.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-300/70 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong className="font-bold">Correction Log:</strong>{' '}
                  {article.corrections
                    .map((c) => `${c.date}: ${c.note}`)
                    .join(' · ')}
                </div>
              )}
            </section>

            {/* Key Takeaways */}
            <section
              aria-label="Key takeaways"
              className="article-takeaways mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#111827]"
            >
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#B91C1C] dark:text-[#F87171]">
                Key Takeaways
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {article.keyTakeaways.map((point, index) => (
                  <li key={index} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C8102E]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Long-Form Editorial Body */}
            <div className="mt-8 space-y-8 text-[17px] leading-[1.82] text-slate-800 dark:text-slate-200">
              {article.sections.map((section, sIdx) => (
                <section
                  key={sIdx}
                  id={section.heading ? `section-${sIdx}` : undefined}
                  className="scroll-mt-28 space-y-5"
                >
                  {section.heading && (
                    <h2 className="pt-2 font-serif text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px] dark:text-white">
                      {section.heading}
                    </h2>
                  )}

                  {section.paragraphs.map((paragraph, pIdx) => (
                    <p
                      key={pIdx}
                      className={sIdx === 0 && pIdx === 0 ? 'editorial-dropcap' : ''}
                    >
                      {paragraph}
                    </p>
                  ))}

                  {/* Contextual In-Depth Internal Links after opening section */}
                  {sIdx === 0 && contextualLinks.length > 0 && (
                    <aside
                      aria-label="Related coverage in depth"
                      className="my-6 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 dark:border-slate-800 dark:bg-[#0F1522]"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B91C1C] dark:text-[#F87171]">
                        Also Read on {PUBLICATION.name}
                      </span>
                      <ul className="mt-2.5 space-y-2 text-sm">
                        {contextualLinks.map((linkItem) => (
                          <li key={linkItem.slug} className="flex items-start gap-2">
                            <ArrowRight
                              className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B91C1C] dark:text-[#F87171]"
                              aria-hidden="true"
                            />
                            <Link
                              href={linkItem.url}
                              className="font-semibold leading-snug text-slate-900 hover:text-[#B91C1C] hover:underline dark:text-slate-100 dark:hover:text-[#F87171]"
                            >
                              {linkItem.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </aside>
                  )}

                  {/* Insert Pull Quote after section 1 */}
                  {sIdx === 1 && article.pullQuote && (
                    <blockquote className="my-8 rounded-r-2xl border-l-4 border-[#C8102E] bg-slate-50 px-6 py-5 dark:bg-[#111827]">
                      <p className="font-serif text-xl font-medium italic leading-relaxed text-slate-950 dark:text-white">
                        &ldquo;{article.pullQuote.text}&rdquo;
                      </p>
                      <footer className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        — {article.pullQuote.attribution}
                      </footer>
                    </blockquote>
                  )}

                  {/* Below-the-fold in-article AdSense slot after section 1 */}
                  {sIdx === 1 && (
                    <AdSenseUnit
                      variant="in-article"
                      suppressAds={!gateStatus.adEligible}
                    />
                  )}
                </section>
              ))}
            </div>

            {/* Verified Data Table */}
            {article.dataTable && (
              <section
                aria-label={article.dataTable.title}
                className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="font-serif text-lg font-bold text-slate-950 dark:text-white">
                    {article.dataTable.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {article.dataTable.sourceNote}
                  </p>
                </div>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={`${article.dataTable.title} scrollable table`}
                  className="overflow-x-auto focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#B91C1C]"
                >
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                        {article.dataTable.headers.map((head) => (
                          <th key={head} className="px-4 py-3 font-semibold">
                            {head}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {article.dataTable.rows.map((row) => (
                        <tr key={row.label}>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                            {row.label}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                            {row.metric}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#B91C1C] dark:text-[#F87171]">
                            {row.change}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {row.context}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Reader FAQs */}
            {article.faqs && article.faqs.length > 0 && (
              <section
                id="article-faq"
                aria-labelledby="faq-heading"
                className="mt-10 scroll-mt-24 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#111827]"
              >
                <h2
                  id="faq-heading"
                  className="font-serif text-xl font-bold text-slate-950 dark:text-white"
                >
                  Frequently Asked Questions
                </h2>
                <dl className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {article.faqs.map((faq, idx) => (
                    <div key={idx} className="py-4 first:pt-1 last:pb-0">
                      <dt className="font-semibold text-slate-950 dark:text-white">
                        {faq.question}
                      </dt>
                      <dd className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {faq.answer}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Primary Citations */}
            {article.citations.length > 0 && (
              <section
                aria-labelledby="citations-heading"
                className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800"
              >
                <h2
                  id="citations-heading"
                  className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100"
                >
                  Primary Sources & Documentation
                </h2>
                <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {article.citations.map((cite) => (
                    <li key={cite.id}>
                      <strong className="font-semibold text-slate-900 dark:text-slate-200">
                        [{cite.id}] {cite.source}:
                      </strong>{' '}
                      {cite.detail}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Granular Topics & Tags */}
            <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-6 dark:border-slate-800">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Topics:</span>
              </span>
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/tag/${slugifyTag(tag)}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-[#F87171]"
                >
                  {formatTagDisplayName(tag)}
                </Link>
              ))}
            </div>

            {/* Bottom Article Social & Native Share Strip */}
            <ArticleBottomShareBar
              title={article.title}
              canonicalUrl={canonicalUrl}
            />

            {/* Google Discover & RSS Reader Follow Card */}
            <DiscoverFollowCard
              articleCount={allArticles.length}
              categoryName={category?.name ?? article.category}
              categorySlug={article.category}
            />

            {/* Correspondent E-E-A-T Card */}
            {author && (
              <section
                aria-label="About the correspondent"
                className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                      Verified Correspondent
                    </span>
                    <h2 className="mt-1 font-serif text-xl font-bold text-slate-950 dark:text-white">
                      <Link
                        href={`/authors/${author.slug}`}
                        className="hover:underline"
                      >
                        {author.name}
                      </Link>
                    </h2>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {author.role} · {author.location}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {author.bio}
                    </p>
                  </div>
                  <Link
                    href={`/authors/${author.slug}`}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:border-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <span>Full profile</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </section>
            )}

            {/* Topic Hubs & Editorial Trust Strip */}
            <section
              aria-label="Explore topic hubs and editorial policies"
              className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                Explore Desks &amp; Editorial Standards
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <Link
                  href={`/category/${article.category}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {category?.name ?? article.category} Desk
                </Link>
                <Link
                  href={`/category/${article.category}/${subcategory.slug}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {subcategory.name}
                </Link>
                <Link
                  href="/archive"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  News Archive
                </Link>
                <Link
                  href="/topics"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Topic Directory
                </Link>
              </div>
              <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <Link href="/editorial-policy" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Editorial Policy
                </Link>
                <Link href="/fact-checking-policy" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Fact-Checking Policy
                </Link>
                <Link href="/corrections-policy" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Corrections Policy
                </Link>
                <Link href="/ownership-funding" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Ownership &amp; Funding
                </Link>
                <Link href="/disclaimer" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Advertising Disclaimer
                </Link>
                <Link href="/authors" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Correspondents
                </Link>
                <Link href="/privacy" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Privacy Policy
                </Link>
                <Link href="/cookie-policy" className="font-medium hover:text-[#B91C1C] hover:underline">
                  Cookie Policy
                </Link>
              </div>
            </section>
          </article>

          {/* Article Right Sidebar: In This Report TOC + Recommended Stories */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="lg:sticky lg:top-28 lg:space-y-6">
              {tocSections.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                    In This Report
                  </h2>
                  <ol className="mt-3 space-y-2 text-sm">
                    {tocSections.map((sec, idx) => (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          className="flex items-start gap-2 text-slate-700 transition-colors hover:text-[#B91C1C] dark:text-slate-300 dark:hover:text-[#F87171]"
                        >
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                            0{idx + 1}
                          </span>
                          <span className="leading-snug">{sec.heading}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Recommended Stories */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
                <h2 className="border-b border-slate-200 pb-3 text-xs font-bold uppercase tracking-wider text-slate-950 dark:border-slate-800 dark:text-white">
                  Recommended Stories
                </h2>
                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {recommended.map((item) => (
                    <li key={item.slug} className="py-3.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/article/${item.slug}`}
                        className="group flex items-start gap-3"
                      >
                        <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                          <EditorialImage
                            src={item.image.url}
                            alt={item.image.alt}
                            sizes="90px"
                            aspectClass="aspect-[16/10]"
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                            {getCategoryBySlug(item.category)?.name ?? item.category}
                          </span>
                          <h3 className="mt-0.5 line-clamp-2 text-sm font-bold leading-snug text-slate-950 group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                            {item.title}
                          </h3>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Editorial Verification & Corrections Card */}
              <section
                aria-label="Editorial verification and sourcing standards"
                className="rounded-2xl border border-slate-200 bg-slate-50/90 p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Newsroom Verification</span>
                  </div>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                    {verificationMeta.shortLabel}
                  </span>
                </div>
                <dl className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-slate-800 dark:text-slate-200">Correspondent</dt>
                    <dd className="text-right">{author?.name ?? 'Flash Newss Desk'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-slate-800 dark:text-slate-200">Desk Bureau</dt>
                    <dd className="text-right">{article.location}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-slate-800 dark:text-slate-200">Primary Sources</dt>
                    <dd className="text-right">{article.citations.length} cited records</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="font-semibold text-slate-800 dark:text-slate-200">Last Reviewed</dt>
                    <dd className="text-right">{formatEditorialDate(article.dateModified)}</dd>
                  </div>
                </dl>
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-200/80 pt-3 text-[11px] dark:border-slate-800">
                  <Link
                    href="/editorial-policy"
                    className="font-semibold text-slate-700 hover:text-[#C8102E] hover:underline dark:text-slate-300"
                  >
                    Editorial Standards
                  </Link>
                  <Link
                    href="/contact"
                    className="font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
                  >
                    Report a Correction →
                  </Link>
                </div>
              </section>
            </div>
          </aside>
        </div>

        {/* Related Articles Grid (6 high-res Discover recirculation cards) */}
        {related.length > 0 && (
          <section
            aria-labelledby="related-articles-heading"
            className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#B91C1C] dark:text-[#F87171]">
                  Continue Reading
                </span>
                <h2
                  id="related-articles-heading"
                  className="mt-0.5 font-serif text-2xl font-bold text-slate-950 dark:text-white"
                >
                  Related Articles
                </h2>
              </div>
              <Link
                href={`/category/${article.category}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
              >
                <span>More in {category?.name ?? article.category}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <article
                  key={item.slug}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
                >
                  <Link
                    href={`/article/${item.slug}`}
                    tabIndex={-1}
                    className="block overflow-hidden"
                  >
                    <EditorialImage
                      src={item.image.url}
                      alt={item.image.alt}
                      sizes="(max-width: 640px) calc(100vw - 32px), (max-width: 1024px) 46vw, 380px"
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                      {getCategoryBySlug(item.category)?.name ?? item.category}
                    </span>
                    <h3 className="mt-1.5 line-clamp-2 font-serif text-base font-bold leading-snug text-slate-950 group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                      <Link href={`/article/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.deck}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                      {formatEditorialDate(item.datePublished)} · {item.readTimeMinutes} min read
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* More Trending on Google Discover (Cross-Desk Exploration + Follow Feed) */}
        {discoverTrending.length > 0 && (
          <section
            aria-labelledby="discover-trending-heading"
            className="mt-12 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:p-7 dark:border-slate-800 dark:bg-[#0F1522]"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[#B91C1C] dark:text-[#F87171]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Across the Wire</span>
                </span>
                <h2
                  id="discover-trending-heading"
                  className="mt-1 font-serif text-xl font-bold text-slate-950 sm:text-2xl dark:text-white"
                >
                  Trending Stories Across Other Desks
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <a
                  href="/feed.xml"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Rss className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                  <span>Follow via RSS</span>
                </a>
                <Link
                  href="/archive"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <span>Full News Archive</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {discoverTrending.map((item) => (
                <article
                  key={item.slug}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700"
                >
                  <Link
                    href={`/article/${item.slug}`}
                    tabIndex={-1}
                    className="block overflow-hidden"
                  >
                    <EditorialImage
                      src={item.image.url}
                      alt={item.image.alt}
                      sizes="(max-width: 640px) calc(100vw - 64px), (max-width: 1024px) 46vw, 280px"
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                      {getCategoryBySlug(item.category)?.name ?? item.category}
                    </span>
                    <h3 className="mt-1 line-clamp-3 font-serif text-sm font-bold leading-snug text-slate-950 group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                      <Link href={`/article/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p className="mt-auto pt-2 text-[11px] text-slate-600 dark:text-slate-300">
                      {formatEditorialDate(item.datePublished)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
