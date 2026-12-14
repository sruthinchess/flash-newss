import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, execSync } from 'node:child_process';

const ROOT = process.cwd();
const APP_DIR = path.join(ROOT, 'app');
const API_DIR = path.join(APP_DIR, 'api');
const API_STASH = path.join(ROOT, '.cf-stash-api');
const NEXT_CACHE = path.join(ROOT, '.next');
const OUT_DIR = path.join(ROOT, 'out');
const IS_GITHUB_PAGES = process.env.GITHUB_PAGES_EXPORT === '1';
const SITE_URL = (
  process.env.SITE_URL ||
  process.env.CLOUDFLARE_SITE_URL ||
  (IS_GITHUB_PAGES ? 'https://flash-newss.github.io' : 'https://flash-newss.sandya-designs.workers.dev')
).replace(/\/+$/, '');

const FILES_TO_MAKE_STATIC = [
  'app/page.tsx',
  'app/archive/page.tsx',
  'app/article/[slug]/page.tsx',
  'app/authors/page.tsx',
  'app/authors/[slug]/page.tsx',
  'app/category/[slug]/page.tsx',
  'app/category/[slug]/[subslug]/page.tsx',
  'app/smartphones/page.tsx',
  'app/stories/page.tsx',
  'app/tag/[slug]/page.tsx',
  'app/topics/page.tsx',
  'app/robots.ts',
  'app/sitemap.ts',
  'app/sitemap-index.xml/route.ts',
  'app/sitemap_index.xml/route.ts',
  'app/article-sitemap.xml/route.ts',
  'app/article_sitemap.xml/route.ts',
  'app/category-sitemap.xml/route.ts',
  'app/category_sitemap.xml/route.ts',
  'app/news-sitemap.xml/route.ts',
  'app/news_sitemap.xml/route.ts',
  'app/topic-sitemap.xml/route.ts',
  'app/topic_sitemap.xml/route.ts',
  'app/image-sitemap.xml/route.ts',
  'app/image_sitemap.xml/route.ts',
  'app/feed.xml/route.ts',
  'app/atom.xml/route.ts',
  'app/feed.json/route.ts',
  'app/llms.txt/route.ts',
  'app/llms-full.txt/route.ts',
  'app/indexnow-key.txt/route.ts',
];

const SEARCH_PARAM_PAGES = new Set([
  'app/archive/page.tsx',
  'app/category/[slug]/page.tsx',
  'app/smartphones/page.tsx',
]);

const backups = new Map();

function backupAndPatch(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return;
  const orig = fs.readFileSync(full, 'utf8');
  backups.set(full, orig);

  let next = orig
    .replace(/export const dynamic\s*=\s*['"][^'"]+['"];?/g, "export const dynamic = 'force-static';")
    .replace(/export const dynamicParams\s*=\s*true;?/g, 'export const dynamicParams = false;')
    .replace(/export const revalidate\s*=\s*[^;]+;?/g, "export const dynamic = 'force-static';");

  // Deduplicate if multiple `export const dynamic = 'force-static';` lines emerged
  let seenDynamic = false;
  next = next
    .split('\n')
    .filter((line) => {
      if (line.trim() === "export const dynamic = 'force-static';") {
        if (seenDynamic) return false;
        seenDynamic = true;
      }
      return true;
    })
    .join('\n');

  if (!seenDynamic) {
    next = `export const dynamic = 'force-static';\n${next}`;
  }

  // Cleanly strip searchParams parameters for static page-1 export on archive/category/smartphones
  if (SEARCH_PARAM_PAGES.has(relPath)) {
    next = next
      .replace(/searchParams\?:\s*Promise<[^>]+>;\s*/g, '')
      .replace(/\{\s*params,\s*searchParams,?\s*\}/g, '{ params }')
      .replace(/\{\s*searchParams,?\s*\}\s*:\s*\{\s*\}/g, '')
      .replace(/searchParams\s*\?\s*await\s+searchParams\s*:\s*\{\}/g, '({} as { page?: string; q?: string })');
  }

  fs.writeFileSync(full, next, 'utf8');
}

function restoreAll() {
  for (const [full, content] of backups.entries()) {
    fs.writeFileSync(full, content, 'utf8');
  }
  if (fs.existsSync(API_STASH)) {
    if (fs.existsSync(API_DIR)) {
      fs.rmSync(API_DIR, { recursive: true, force: true });
    }
    fs.renameSync(API_STASH, API_DIR);
  }
}

try {
  console.log('[cloudflare-build] Preparing static export for', SITE_URL);
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.rmSync(NEXT_CACHE, { recursive: true, force: true });

  if (fs.existsSync(API_STASH)) {
    fs.rmSync(API_STASH, { recursive: true, force: true });
  }
  if (fs.existsSync(API_DIR)) {
    fs.renameSync(API_DIR, API_STASH);
  }

  for (const rel of FILES_TO_MAKE_STATIC) {
    backupAndPatch(rel);
  }

  execSync('npx next build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      STATIC_EXPORT: '1',
      CLOUDFLARE_EXPORT: '1',
      NEXT_PUBLIC_STATIC_EXPORT: '1',
      SITE_URL,
      APP_URL: SITE_URL,
      NEXT_PUBLIC_APP_URL: SITE_URL,
    },
  });
} finally {
  restoreAll();
  console.log('[cloudflare-build] Restored original dynamic Next.js app files');
}

// Generate static CDN JSON endpoints under out/api/ so client Search, Pagination & AI Feed work 100% cleanly on Cloudflare Pages
console.log('[cloudflare-build] Generating static CDN JSON endpoints under out/api/');
execSync(
  `npx --yes tsx -e "
import fs from 'node:fs';
import path from 'node:path';
import { AUTHORS, CATEGORIES, PUBLICATION, getAuthorBySlug, getCategoryBySlug } from './lib/news-data';
import { getAllArticles, getAllLiveTags } from './lib/article-store';
import { filterApprovedArticlesForIndexing } from './lib/quality-gate';
import { resolveArticleSubcategory, SUBCATEGORIES } from './lib/taxonomy';
import { evaluateDiscoverReadiness, isTimelyNewsArticle, toArticleCardSummary } from './lib/discover';
import { buildAnswerFirstSummary, classifyArticleVerificationStatus, runFullSiteSeoAudit } from './lib/editorial-intel';
import { buildGscMonitoringInsights } from './lib/seo-engine';
import { DAILY_POLLS, tallyPollVotes } from './lib/polls-quizzes';

const siteUrl = '${SITE_URL}';
const outApi = path.join(process.cwd(), 'out', 'api');
fs.mkdirSync(outApi, { recursive: true });

const allArticles = getAllArticles();
const { approved, flaggedCount, rejectedCount } = filterApprovedArticlesForIndexing(allArticles);
const categoryNameMap = new Map(CATEGORIES.map((c) => [c.slug, c.name]));

const searchItems = approved.map((article) => ({
  slug: article.slug,
  title: article.title,
  category: article.category,
  categoryName: categoryNameMap.get(article.category) ?? article.category,
  subcategoryName: resolveArticleSubcategory(article).name,
  location: article.location,
  datePublished: article.datePublished,
  tags: article.tags,
}));
fs.writeFileSync(path.join(outApi, 'search'), JSON.stringify(searchItems));

const pollsPayload = {
  ok: true,
  polls: DAILY_POLLS.map((poll) => {
    const tally = tallyPollVotes(poll);
    return {
      ...poll,
      totalVotes: tally.totalVotes,
      options: tally.options,
    };
  }),
};
fs.writeFileSync(path.join(outApi, 'polls'), JSON.stringify(pollsPayload));

const trendingSnapshot = approved.slice(0, 8).map((article) => ({
  topic: article.title.split(':')[0].slice(0, 64),
  region: article.category === 'india' ? 'IN' : 'US',
  trafficLabel: 'High Velocity',
  category: article.category,
  headline: article.title,
  newsSource: 'Flash Newss Editorial Desk',
}));
fs.writeFileSync(path.join(outApi, 'trending-live'), JSON.stringify({
  ok: true,
  source: 'Flash Newss Editorial Snapshot',
  fetchedAt: new Date().toISOString(),
  count: trendingSnapshot.length,
  trends: trendingSnapshot,
  publishStatus: {
    lastPublishedAt: approved[0]?.datePublished ?? new Date().toISOString(),
    nextScheduledAt: new Date(Date.now() + 3600_000).toISOString(),
    totalGenerated: approved.length,
  },
}));

const cardItems = approved.map((a) => toArticleCardSummary(a));
fs.writeFileSync(path.join(outApi, 'articles'), JSON.stringify({
  ok: true,
  storageCapacity: 'unlimited',
  total: cardItems.length,
  offset: 0,
  count: cardItems.length,
  items: cardItems,
}));

const aiFeedPayload = {
  publisher: {
    name: PUBLICATION.name,
    legalName: PUBLICATION.legalName,
    url: siteUrl,
    description: PUBLICATION.description,
    editorialPolicy: siteUrl + '/editorial-policy',
    authorsMasthead: siteUrl + '/authors',
    smartphonesHub: siteUrl + '/smartphones',
    llmsTxt: siteUrl + '/llms.txt',
    llmsFullTxt: siteUrl + '/llms-full.txt',
  },
  generatedAt: new Date().toISOString(),
  totalArticles: approved.length,
  articles: approved.map((article) => {
    const author = getAuthorBySlug(article.authorSlug);
    const category = getCategoryBySlug(article.category);
    const verification = classifyArticleVerificationStatus(article);
    return {
      url: siteUrl + '/article/' + article.slug,
      slug: article.slug,
      title: article.title,
      answerSummary: buildAnswerFirstSummary(article),
      summary: article.deck,
      verificationStatus: verification.status,
      verificationLabel: verification.label,
      category: category?.name ?? article.category,
      categorySlug: article.category,
      location: article.location,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      author: author ? { name: author.name, role: author.role, url: siteUrl + '/authors/' + author.slug } : null,
      image: siteUrl + article.image.url,
      keyTakeaways: article.keyTakeaways,
      faqs: article.faqs ?? [],
      citations: article.citations,
      tags: article.tags,
    };
  }),
};
fs.writeFileSync(path.join(outApi, 'ai-feed'), JSON.stringify(aiFeedPayload));

const audit = runFullSiteSeoAudit(allArticles, AUTHORS, CATEGORIES);
const gscInsights = buildGscMonitoringInsights(allArticles, AUTHORS, CATEGORIES);
fs.writeFileSync(path.join(outApi, 'seo-audit'), JSON.stringify({ ok: true, audit, gscInsights }));

const nowMs = Date.now();
const news48hMs = 48 * 60 * 60 * 1000;
const indexedArticles = approved.map((article) => {
  const author = getAuthorBySlug(article.authorSlug);
  const disc = evaluateDiscoverReadiness(article, author);
  return {
    slug: article.slug,
    url: siteUrl + '/article/' + article.slug,
    title: article.title,
    category: article.category,
    datePublished: article.datePublished,
    dateModified: article.dateModified,
    isDiscoverReady: disc.isDiscoverReady,
  };
});
const indexableTags = getAllLiveTags().filter((t) => t.count >= 6);
const categoryUrls = CATEGORIES.filter((c) => approved.some((a) => a.category === c.slug)).map((c) => siteUrl + '/category/' + c.slug);
const subcategoryUrls = SUBCATEGORIES.filter((s) => approved.some((a) => a.category === s.parent && a.subcategory === s.slug)).map((s) => siteUrl + '/category/' + s.parent + '/' + s.slug);
const authorUrls = AUTHORS.map((a) => siteUrl + '/authors/' + a.slug);
const tagUrls = indexableTags.map((t) => siteUrl + '/tag/' + t.slug);
const staticUrls = [
  siteUrl,
  siteUrl + '/archive',
  siteUrl + '/stories',
  siteUrl + '/smartphones',
  siteUrl + '/topics',
  siteUrl + '/authors',
  siteUrl + '/engineering-guide',
  siteUrl + '/editorial-policy',
  siteUrl + '/fact-checking-policy',
  siteUrl + '/corrections-policy',
  siteUrl + '/ownership-funding',
  siteUrl + '/about',
  siteUrl + '/contact',
  siteUrl + '/privacy',
  siteUrl + '/cookie-policy',
  siteUrl + '/terms',
  siteUrl + '/disclaimer',
];
const canonicalUrls = Array.from(new Set([
  ...staticUrls,
  ...indexedArticles.map((a) => a.url),
  ...categoryUrls,
  ...subcategoryUrls,
  ...authorUrls,
  ...tagUrls,
]));
const newsSitemapEligible48h = approved.filter((article) => {
  if (!isTimelyNewsArticle(article)) return false;
  const pubMs = Date.parse(article.datePublished);
  return !Number.isNaN(pubMs) && nowMs - pubMs >= -60000 && nowMs - pubMs <= news48hMs;
}).length;

fs.writeFileSync(path.join(outApi, 'indexing'), JSON.stringify({
  ok: true,
  indexedAt: new Date().toISOString(),
  siteUrl,
  googleSiteVerification: 'nL0of1jyPDJd-NbHqhzlPL97FshSe6FrmnIy2_KOAuE',
  googleSiteVerificationTokens: [
    'nL0of1jyPDJd-NbHqhzlPL97FshSe6FrmnIy2_KOAuE',
    'XxOk-HJ1yyVLcf5wp4U-Yl6ow22THrIOoRYJA2QqAds',
  ],
  adsenseAccount: 'ca-pub-8935639481468155',
  indexNowConfigured: true,
  sitemaps: {
    sitemapIndex: siteUrl + '/sitemap-index.xml',
    xmlSitemap: siteUrl + '/sitemap.xml',
    articleSitemap: siteUrl + '/article-sitemap.xml',
    categorySitemap: siteUrl + '/category-sitemap.xml',
    googleNewsSitemap: siteUrl + '/news-sitemap.xml',
    topicSitemap: siteUrl + '/topic-sitemap.xml',
    discoverImageSitemap: siteUrl + '/image-sitemap.xml',
    robotsTxt: siteUrl + '/robots.txt',
    adsTxt: siteUrl + '/ads.txt',
    llmsTxt: siteUrl + '/llms.txt',
    llmsFullTxt: siteUrl + '/llms-full.txt',
    aiFeed: siteUrl + '/api/ai-feed',
    indexNowKeyFile: siteUrl + '/f7a9c4e2b81d405693c1e7a2b5d8f014.txt',
    rssFeed: siteUrl + '/feed.xml',
    atomFeed: siteUrl + '/atom.xml',
    jsonFeed: siteUrl + '/feed.json',
    webSubHub: 'https://pubsubhubbub.appspot.com/',
  },
  totalIndexedUrls: canonicalUrls.length,
  totalCorpusArticles: allArticles.length,
  totalIndexedArticles: indexedArticles.length,
  qualityGateFlaggedNoindexed: flaggedCount,
  qualityGateRejectedNoindexed: rejectedCount,
  discoverApprovedArticles: indexedArticles.filter((a) => a.isDiscoverReady).length,
  newsSitemapEligible48h,
  canonicalUrls,
  articles: indexedArticles,
}));
"`,
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      SITE_URL,
      APP_URL: SITE_URL,
      NEXT_PUBLIC_APP_URL: SITE_URL,
    },
  }
);

// Export extra article/news sitemap shards if corpus exceeds 50,000 article URLs or 1,000 48h Google News URLs
const extraShardFiles = [];
execSync(
  `npx --yes tsx -e "
import fs from 'node:fs';
import path from 'node:path';
import { getAllArticles } from './lib/article-store';
import { filterApprovedArticlesForIndexing } from './lib/quality-gate';
import { formatArticleSitemapShards, formatNewsSitemapShards } from './lib/discover';

const outDir = path.join(process.cwd(), 'out');
const siteUrl = '${SITE_URL}';
const { approved } = filterApprovedArticlesForIndexing(getAllArticles());
const created = [];

const articleShards = formatArticleSitemapShards(approved, siteUrl);
for (let i = 1; i < articleShards.length; i += 1) {
  const name = 'article-sitemap-' + (i + 1) + '.xml';
  fs.writeFileSync(path.join(outDir, name), articleShards[i], 'utf8');
  created.push(name);
}

const newsShards = formatNewsSitemapShards(approved, siteUrl, Date.now());
for (let i = 1; i < newsShards.length; i += 1) {
  const name = 'news-sitemap-' + (i + 1) + '.xml';
  fs.writeFileSync(path.join(outDir, name), newsShards[i], 'utf8');
  created.push(name);
}

fs.writeFileSync(path.join(outDir, '.extra-shards.json'), JSON.stringify(created), 'utf8');
"`,
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      SITE_URL,
      APP_URL: SITE_URL,
      NEXT_PUBLIC_APP_URL: SITE_URL,
    },
  }
);
const extraShardsPath = path.join(OUT_DIR, '.extra-shards.json');
if (fs.existsSync(extraShardsPath)) {
  const parsed = JSON.parse(fs.readFileSync(extraShardsPath, 'utf8'));
  extraShardFiles.push(...parsed);
  fs.rmSync(extraShardsPath, { force: true });
}

// Add clean underscore sitemap aliases so GSC submissions for underscore variants also return HTTP 200 XML
const sitemapAliasPairs = [
  ['sitemap-index.xml', 'sitemap_index.xml'],
  ['article-sitemap.xml', 'article_sitemap.xml'],
  ['category-sitemap.xml', 'category_sitemap.xml'],
  ['news-sitemap.xml', 'news_sitemap.xml'],
  ['topic-sitemap.xml', 'topic_sitemap.xml'],
  ['image-sitemap.xml', 'image_sitemap.xml'],
];
for (const [srcName, aliasName] of sitemapAliasPairs) {
  const srcFile = path.join(OUT_DIR, srcName);
  const dstFile = path.join(OUT_DIR, aliasName);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, dstFile);
  }
}

// Write Cloudflare Pages _redirects for clean sitemap & feed path normalization without 404s
const cfRedirects = `/sitemap /sitemap.xml 301
/sitemap/ /sitemap.xml 301
/sitemap.xml/ /sitemap.xml 301
/sitemap-index.xml/ /sitemap-index.xml 301
/sitemap_index.xml/ /sitemap_index.xml 301
/article-sitemap.xml/ /article-sitemap.xml 301
/article_sitemap.xml/ /article_sitemap.xml 301
/category-sitemap.xml/ /category-sitemap.xml 301
/category_sitemap.xml/ /category_sitemap.xml 301
/news-sitemap.xml/ /news-sitemap.xml 301
/news_sitemap.xml/ /news_sitemap.xml 301
/topic-sitemap.xml/ /topic-sitemap.xml 301
/topic_sitemap.xml/ /topic_sitemap.xml 301
/image-sitemap.xml/ /image-sitemap.xml 301
/image_sitemap.xml/ /image_sitemap.xml 301
/robots.txt/ /robots.txt 301
/feed.xml/ /feed.xml 301
/atom.xml/ /atom.xml 301
/feed.json/ /feed.json 301
${extraShardFiles.map((f) => `/${f}/ /${f} 301`).join('\n')}
`;
fs.writeFileSync(path.join(OUT_DIR, '_redirects'), cfRedirects.trimEnd() + '\n', 'utf8');

// Write Cloudflare Pages _headers: keep security headers global, apply X-Robots-Tag: index only on HTML/image routes (never on XML sitemaps or robots.txt)
const contentRobotsTag =
  '  X-Robots-Tag: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const htmlContentRoutes = [
  '/',
  '/article/*',
  '/category/*',
  '/authors/*',
  '/authors',
  '/tag/*',
  '/archive',
  '/stories',
  '/smartphones',
  '/topics',
  '/about',
  '/contact',
  '/editorial-policy',
  '/fact-checking-policy',
  '/corrections-policy',
  '/ownership-funding',
  '/privacy',
  '/cookie-policy',
  '/terms',
  '/disclaimer',
  '/engineering-guide',
];

const allXmlFiles = [
  'sitemap.xml',
  'sitemap-index.xml',
  'sitemap_index.xml',
  'article-sitemap.xml',
  'article_sitemap.xml',
  'category-sitemap.xml',
  'category_sitemap.xml',
  'news-sitemap.xml',
  'news_sitemap.xml',
  'topic-sitemap.xml',
  'topic_sitemap.xml',
  'image-sitemap.xml',
  'image_sitemap.xml',
  ...extraShardFiles,
];

const cfHeaders = `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()

${htmlContentRoutes.map((route) => `${route}\n${contentRobotsTag}`).join('\n\n')}

/images/*
  Cache-Control: public, max-age=31536000, immutable
  X-Robots-Tag: index, follow

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable

/ads.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/robots.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=300, must-revalidate

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/llms-full.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/f7a9c4e2b81d405693c1e7a2b5d8f014.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/indexnow-key.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

${allXmlFiles
  .map(
    (file) => `/${file}
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=0, must-revalidate
  Access-Control-Allow-Origin: *`
  )
  .join('\n\n')}

/feed.xml
  Content-Type: application/rss+xml; charset=utf-8
  Cache-Control: public, max-age=300, must-revalidate

/atom.xml
  Content-Type: application/atom+xml; charset=utf-8
  Cache-Control: public, max-age=300, must-revalidate

/feed.json
  Content-Type: application/feed+json; charset=utf-8
  Cache-Control: public, max-age=300, must-revalidate

/api/*
  Content-Type: application/json; charset=utf-8
  Cache-Control: public, max-age=300, must-revalidate
`;
fs.writeFileSync(path.join(OUT_DIR, '_headers'), cfHeaders, 'utf8');

// Write .nojekyll and resolve <dir>.html + <dir>/ collisions for GitHub Pages and static servers
fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '', 'utf8');

function fixHtmlDirectoryCollisions(dir) {
  let fixed = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const subdirs = new Set(entries.filter((e) => e.isDirectory()).map((e) => e.name));
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== 'index.html' && entry.name !== '404.html') {
      const base = entry.name.slice(0, -'.html'.length);
      if (subdirs.has(base)) {
        const indexTarget = path.join(dir, base, 'index.html');
        if (!fs.existsSync(indexTarget)) {
          fs.copyFileSync(path.join(dir, entry.name), indexTarget);
          fixed += 1;
        }
      }
    } else if (entry.isDirectory()) {
      fixed += fixHtmlDirectoryCollisions(path.join(dir, entry.name));
    }
  }
  return fixed;
}

const fixedCollisions = fixHtmlDirectoryCollisions(OUT_DIR);
console.log(`[static-build] Resolved ${fixedCollisions} HTML/directory route collision(s) and wrote .nojekyll`);

// Pre-deployment XML sitemap, URL target, asset path, and robots.txt validation gate
console.log('[static-build] Validating all generated XML sitemaps, URLs, asset paths, 404.html, and robots.txt...');
execFileSync('npx', ['--yes', 'tsx', 'scripts/validate-cloudflare-out.ts'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    SITE_URL,
    CLOUDFLARE_SITE_URL: SITE_URL,
  },
});
console.log('[static-build] Completed static export to out/');
