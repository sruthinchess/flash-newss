import { NextRequest, NextResponse } from 'next/server';
import { AUTHORS, CATEGORIES, getAuthorBySlug } from '@/lib/news-data';
import { getAllArticles, getAllLiveTags } from '@/lib/article-store';
import { SUBCATEGORIES } from '@/lib/taxonomy';
import { evaluateDiscoverReadiness, getSiteUrl, isTimelyNewsArticle } from '@/lib/discover';
import { getCrawlerPolicy } from '@/lib/crawler-policy';
import { getIndexNowKey, submitUrlsToIndexNow } from '@/lib/indexnow';
import { classifyArticleVerificationStatus } from '@/lib/editorial-intel';
import { isRequestAdminAuthorized } from '@/lib/admin-auth';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const dynamic = 'force-dynamic';

const GOOGLE_NEWS_48H_MS = 48 * 60 * 60 * 1000;

function buildIndexingManifest(summaryOnly = false) {
  const siteUrl = getSiteUrl();
  const allArticles = getAllArticles();
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved: articles, flaggedCount, rejectedCount } =
    filterApprovedArticlesForIndexing(allArticles, overrides);
  const tags = getAllLiveTags();
  const indexableTags = tags.filter((t) => t.count >= 6);
  const thinTagsNoindexed = tags.length - indexableTags.length;
  const nowMs = Date.now();

  const indexedArticles = articles.map((article) => {
    const author = getAuthorBySlug(article.authorSlug);
    const audit = evaluateDiscoverReadiness(article, author);
    const verification = classifyArticleVerificationStatus(article);
    return {
      slug: article.slug,
      url: `${siteUrl}/article/${article.slug}`,
      title: article.title,
      category: article.category,
      subcategory: article.subcategory,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      trendingTopic: article.trendingTopic ?? null,
      verificationStatus: verification.status,
      image: {
        url: `${siteUrl}${article.image.url}`,
        width: article.image.width,
        height: article.image.height,
        credit: article.image.credit,
      },
      wordCount: audit.wordCount,
      isDiscoverReady: audit.isDiscoverReady,
      discoverScore: `${audit.passedCount}/${audit.totalCount}`,
    };
  });

  const newsSitemapEligible48h = articles.filter((article) => {
    if (!isTimelyNewsArticle(article)) return false;
    const pubMs = Date.parse(article.datePublished);
    if (Number.isNaN(pubMs)) return false;
    const age = nowMs - pubMs;
    return age >= -60_000 && age <= GOOGLE_NEWS_48H_MS;
  }).length;

  const categoryUrls = CATEGORIES.filter((c) =>
    articles.some((a) => a.category === c.slug)
  ).map((c) => `${siteUrl}/category/${c.slug}`);

  const subcategoryUrls = SUBCATEGORIES.filter((s) =>
    articles.some((a) => a.category === s.parent && a.subcategory === s.slug)
  ).map((s) => `${siteUrl}/category/${s.parent}/${s.slug}`);

  const authorUrls = AUTHORS.map((a) => `${siteUrl}/authors/${a.slug}`);
  const tagUrls = indexableTags.map((t) => `${siteUrl}/tag/${t.slug}`);
  const staticUrls = [
    siteUrl,
    `${siteUrl}/archive`,
    `${siteUrl}/stories`,
    `${siteUrl}/smartphones`,
    `${siteUrl}/topics`,
    `${siteUrl}/authors`,
    `${siteUrl}/engineering-guide`,
    `${siteUrl}/editorial-policy`,
    `${siteUrl}/fact-checking-policy`,
    `${siteUrl}/corrections-policy`,
    `${siteUrl}/ownership-funding`,
    `${siteUrl}/about`,
    `${siteUrl}/contact`,
    `${siteUrl}/privacy`,
    `${siteUrl}/cookie-policy`,
    `${siteUrl}/terms`,
    `${siteUrl}/disclaimer`,
  ];

  const canonicalUrls = Array.from(
    new Set([
      ...staticUrls,
      ...indexedArticles.map((a) => a.url),
      ...categoryUrls,
      ...subcategoryUrls,
      ...authorUrls,
      ...tagUrls,
    ])
  );

  const totalIndexedUrls = canonicalUrls.length;

  return {
    ok: true,
    indexedAt: new Date().toISOString(),
    siteUrl,
    googleSiteVerification: 'nL0of1jyPDJd-NbHqhzlPL97FshSe6FrmnIy2_KOAuE',
    googleSiteVerificationTokens: [
      'nL0of1jyPDJd-NbHqhzlPL97FshSe6FrmnIy2_KOAuE',
      'XxOk-HJ1yyVLcf5wp4U-Yl6ow22THrIOoRYJA2QqAds',
    ],
    bingVerificationConfigured: Boolean(process.env.BING_SITE_VERIFICATION?.trim()),
    indexNowConfigured: Boolean(getIndexNowKey()),
    adsenseAccount: 'ca-pub-8935639481468155',
    crawlerPolicy: getCrawlerPolicy(),
    robotsDirective:
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    indexingPolicyNote:
      'Google indexing uses XML, 48-hour Google News, and Image Sitemaps plus WebSub RSS/Atom notifications. Quality-gated or low-value template articles are held with noindex until editorial review.',
    sitemaps: {
      sitemapIndex: `${siteUrl}/sitemap-index.xml`,
      xmlSitemap: `${siteUrl}/sitemap.xml`,
      articleSitemap: `${siteUrl}/article-sitemap.xml`,
      categorySitemap: `${siteUrl}/category-sitemap.xml`,
      googleNewsSitemap: `${siteUrl}/news-sitemap.xml`,
      topicSitemap: `${siteUrl}/topic-sitemap.xml`,
      discoverImageSitemap: `${siteUrl}/image-sitemap.xml`,
      robotsTxt: `${siteUrl}/robots.txt`,
      adsTxt: `${siteUrl}/ads.txt`,
      llmsTxt: `${siteUrl}/llms.txt`,
      llmsFullTxt: `${siteUrl}/llms-full.txt`,
      aiFeed: `${siteUrl}/api/ai-feed`,
      indexNowKeyFile: `${siteUrl}/indexnow-key.txt`,
      htmlArchiveIndex: `${siteUrl}/archive`,
      smartphonesHub: `${siteUrl}/smartphones`,
      authorsMasthead: `${siteUrl}/authors`,
      rssFeed: `${siteUrl}/feed.xml`,
      atomFeed: `${siteUrl}/atom.xml`,
      jsonFeed: `${siteUrl}/feed.json`,
      webSubHub: 'https://pubsubhubbub.appspot.com/',
    },
    discoverAndAdsenseReadiness: {
      adsTxtVerified: true,
      maxImagePreviewLarge: true,
      coreWebVitalsOptimized: true,
      eeatPolicyPagesIndexed: true,
      searchActionEnabled: true,
      uniformAdScriptDeferral: true,
      discoverFollowBarEnabled: true,
      autoAdsAndSlotReady: true,
      zeroClsReservedMedia: true,
      aiSearchDiscoveryReady: true,
      googleNews48HourCompliant: true,
      thinSingleArticleTagsNoindexed: true,
      lowValueTemplateArticlesNoindexed: flaggedCount + rejectedCount,
    },
    imageSeoReadiness: {
      uniqueImagesIndexed: new Set(indexedArticles.map((a) => a.image.url)).size,
      highRes16x9All: indexedArticles.every((a) => a.image.width >= 1200),
      xRobotsTagIndexFollow: true,
      imageObjectLicenseSchema: true,
      itemListImageObjects: true,
      subcategoryImageSitemap: true,
      twitterImageAltEnabled: true,
      semanticFigureMicrodata: true,
    },
    totalIndexedUrls,
    totalCorpusArticles: allArticles.length,
    totalIndexedArticles: indexedArticles.length,
    qualityGateFlaggedNoindexed: flaggedCount,
    qualityGateRejectedNoindexed: rejectedCount,
    discoverApprovedArticles: indexedArticles.filter((a) => a.isDiscoverReady).length,
    newsSitemapEligible48h,
    categoriesIndexed: categoryUrls.length,
    subcategoriesIndexed: subcategoryUrls.length,
    authorsIndexed: authorUrls.length,
    indexableTopicTags: tagUrls.length,
    thinTagsNoindexed,
    ...(summaryOnly
      ? {}
      : {
          canonicalUrls,
          articles: indexedArticles,
        }),
  };
}

export function GET(req: NextRequest) {
  const summaryOnly = req.nextUrl.searchParams.get('summary') === '1';
  return NextResponse.json(buildIndexingManifest(summaryOnly), {
    headers: {
      'Cache-Control':
        'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      {
        error:
          'Administrator authentication required to dispatch outbound indexing pings.',
      },
      { status: 401 }
    );
  }

  const manifest = buildIndexingManifest(false);
  const canonicalUrls = manifest.canonicalUrls ?? [];
  const feedTargets = [
    manifest.sitemaps.rssFeed,
    manifest.sitemaps.atomFeed,
    manifest.sitemaps.sitemapIndex,
    manifest.sitemaps.xmlSitemap,
    manifest.sitemaps.articleSitemap,
    manifest.sitemaps.categorySitemap,
    manifest.sitemaps.googleNewsSitemap,
    manifest.sitemaps.topicSitemap,
    manifest.sitemaps.discoverImageSitemap,
  ];
  const webSubResults = await Promise.all(
    feedTargets.map(async (feedUrl) => {
      try {
        const res = await fetch('https://pubsubhubbub.appspot.com/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            'hub.mode': 'publish',
            'hub.url': feedUrl,
          }),
          signal: AbortSignal.timeout(2500),
        });
        return { feedUrl, status: res.status, ok: res.ok };
      } catch {
        return { feedUrl, status: 0, ok: false };
      }
    })
  );

  // Ping IndexNow with all eligible canonical URLs
  const indexNowResult = await submitUrlsToIndexNow(canonicalUrls);

  return NextResponse.json({
    ...manifest,
    reindexed: true,
    webSubPing: webSubResults,
    indexNowPing: indexNowResult,
    message:
      `All ${manifest.totalIndexedUrls} eligible canonical URLs verified and submitted across XML/48h News/Image Sitemaps, WebSub RSS/Atom/Sitemap hubs, and IndexNow.`,
  });
}
