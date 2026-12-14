import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTICLES, AUTHORS, CATEGORIES, getAuthorBySlug } from './news-data';
import {
  SITEMAP_MAX_BYTES,
  SITEMAP_MAX_URLS,
  buildArticleShareUrls,
  buildCategoryCollectionJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildNewsArticleJsonLd,
  buildTagCollectionJsonLd,
  countArticleWords,
  evaluateDiscoverReadiness,
  filterAndSearchArticles,
  filterValidPublishedArticles,
  formatArticleSitemap,
  formatArticleSitemapShards,
  formatAtomFeed,
  formatCategorySitemap,
  formatImageSitemap,
  formatJsonFeed,
  formatNewsSitemap,
  formatNewsSitemapShards,
  formatRssFeed,
  formatSitemapIndex,
  formatTopicSitemap,
  isNonClickbaitHeadline,
  isTimelyNewsArticle,
  selectDiscoverRecommendedArticles,
  splitUrlsetEntries,
  validateSitemapXml,
} from './discover';
import {
  SUBCATEGORIES,
  collectAllTags,
  resolveArticleSubcategory,
  selectAdaptiveVideoRendition,
} from './taxonomy';
import {
  ALL_CATEGORIES,
  doesAlertMatchSubscription,
  filterAlertsByPreferences,
  validateAlertSubscriptionInput,
  validateBroadcastAlertInput,
} from './alerts';
import { extractJsonObject, slugifyHeadline } from './hourly-publisher';
import {
  classifyTrendingCategory,
  extractPressImageCandidatesFromHtml,
  isEditorialWorthyTrend,
  parseGoogleTrendsRss,
  parseImageDimensions,
  parseTrafficCount,
} from './trending-sources';
import sitemap from '../app/sitemap';
import robots from '../app/robots';
import { getArticleStore } from './article-store';
import { filterApprovedArticlesForIndexing } from './quality-gate';

test('all curated articles pass Google Discover readiness checks with 250+ original words, zero boilerplate spam, unique images, and valid categories', () => {
  assert.equal(CATEGORIES.length, 14);
  assert.equal(SUBCATEGORIES.length, 29);
  assert.ok(ARTICLES.length >= 180, `Expected at least 180 curated articles, found ${ARTICLES.length}`);
  assert.equal(getArticleStore().getPublishStatus().storageCapacity, 'unlimited');

  const validCategorySlugs = new Set(CATEGORIES.map((c) => c.slug));
  const seenImages = new Set<string>();

  for (const article of ARTICLES) {
    assert.ok(
      validCategorySlugs.has(article.category),
      `Invalid category "${article.category}" on ${article.slug}`
    );
    seenImages.add(article.image.url);

    const author = getAuthorBySlug(article.authorSlug);
    const audit = evaluateDiscoverReadiness(article, author);
    assert.equal(
      audit.isDiscoverReady,
      true,
      `Article "${article.slug}" failed Discover audit: ${JSON.stringify(
        audit.checks.filter((c) => !c.passed)
      )}`
    );
    assert.ok(
      countArticleWords(article) >= 250,
      `Article "${article.slug}" has ${countArticleWords(article)} words (< 250)`
    );
    const fullText = article.sections.flatMap((s) => s.paragraphs).join(' ');
    assert.equal(
      fullText.includes('anchor the Q1–Q4 2027 operational calendar'),
      false,
      `Article "${article.slug}" must not contain duplicated boilerplate filler`
    );

    const sub = resolveArticleSubcategory(article);
    assert.equal(sub.parent, article.category);
    assert.ok(article.tags.length >= 3, `Article "${article.slug}" needs >= 3 tags`);
  }

  assert.ok(
    seenImages.size >= 300,
    `Expected at least 300 unique real photographs across the newsroom, found ${seenImages.size}`
  );
});

test('headline validator rejects clickbait and accepts broadsheet headlines', () => {
  assert.equal(
    isNonClickbaitHeadline('YOU WILL NOT BELIEVE THIS SHOCKING NEWS!!!'),
    false
  );
  assert.equal(isNonClickbaitHeadline('Short'), false);
  assert.equal(
    isNonClickbaitHeadline(
      'Hyderabad Financial District Adds 40 Global Capability Centers Alongside New Metro Link'
    ),
    true
  );
});

test('NewsArticle and Article JSON-LD emit accurate types and required Discover properties', () => {
  const article = ARTICLES[0];
  const author = getAuthorBySlug(article.authorSlug);
  const jsonLd = buildNewsArticleJsonLd(article, author, 'https://flashnewss.com');

  assert.equal(isTimelyNewsArticle(article), true);
  assert.equal(jsonLd['@type'], 'NewsArticle');

  const evergreen = ARTICLES.find((a) => !isTimelyNewsArticle(a));
  if (evergreen) {
    const evergreenLd = buildNewsArticleJsonLd(
      evergreen,
      getAuthorBySlug(evergreen.authorSlug),
      'https://flashnewss.com'
    );
    assert.equal(evergreenLd['@type'], 'Article');
  }
  assert.equal(jsonLd.headline, article.title);
  assert.equal(jsonLd.datePublished, article.datePublished);
  assert.equal(jsonLd.dateModified, article.dateModified);
  assert.equal(jsonLd.isAccessibleForFree, true);
  assert.ok(Array.isArray(jsonLd.image) && jsonLd.image.length >= 1);
  assert.equal(jsonLd.image[0].representativeOfPage, true);
  assert.ok(jsonLd.image[0].width >= 1200);
  assert.ok(Array.isArray(jsonLd.author) && jsonLd.author.length === 1);
  assert.equal(jsonLd.isPartOf['@type'], 'CollectionPage');
  assert.equal(jsonLd.isPartOf.isPartOf['@type'], 'WebSite');
  assert.ok(Array.isArray(jsonLd.hasPart) && jsonLd.hasPart.length >= 4);
  assert.ok(jsonLd.hasPart.every((part) => part.isAccessibleForFree === true));
  assert.ok(Array.isArray(jsonLd.articleSection) && jsonLd.articleSection.length === 2);

  if (article.faqs?.length) {
    const faqLd = buildFaqJsonLd(article.faqs);
    assert.equal(faqLd['@type'], 'FAQPage');
    assert.equal(faqLd.mainEntity.length, article.faqs.length);
  }
});

test('Category CollectionPage and Tag CollectionPage schemas populate structured metadata', () => {
  const telangana = CATEGORIES.find((c) => c.slug === 'telangana')!;
  const telanganaArticles = ARTICLES.filter((a) => a.category === 'telangana');
  const catSchema = buildCategoryCollectionJsonLd(
    telangana,
    telanganaArticles,
    'https://flashnewss.com'
  );
  assert.equal(catSchema['@type'], 'CollectionPage');
  assert.equal(catSchema.isAccessibleForFree, true);
  assert.equal(catSchema.hasPart.length, telanganaArticles.length);

  const tagSchema = buildTagCollectionJsonLd(
    'Hyderabad',
    'hyderabad',
    telanganaArticles,
    'https://flashnewss.com'
  );
  assert.equal(tagSchema['@type'], 'CollectionPage');
  assert.equal(tagSchema.about['@type'], 'DefinedTerm');
  assert.equal(tagSchema.about.name, 'Hyderabad');
});

test('adaptive video rendition selector respects HLS, WebM, viewport width, and Save-Data constraints', () => {
  const renditions = [
    { src: '/v-480.webm', type: 'video/webm' as const, width: 480, height: 270, bitrateKbps: 600, label: '480p WebM' },
    { src: '/v-720.webm', type: 'video/webm' as const, width: 720, height: 405, bitrateKbps: 1400, label: '720p WebM' },
    { src: '/v-1080.mp4', type: 'video/mp4' as const, width: 1280, height: 720, bitrateKbps: 2600, label: '720p MP4' },
  ];

  const hlsPick = selectAdaptiveVideoRendition(renditions, '/stream.m3u8', {
    viewportWidth: 1440,
    supportsHls: true,
    supportsWebm: true,
  });
  assert.equal(hlsPick?.type, 'application/vnd.apple.mpegurl');

  const saveDataPick = selectAdaptiveVideoRendition(renditions, '/stream.m3u8', {
    viewportWidth: 1440,
    saveData: true,
    supportsHls: true,
    supportsWebm: true,
  });
  assert.equal(saveDataPick?.width, 480);

  const mp4Fallback = selectAdaptiveVideoRendition(renditions, undefined, {
    viewportWidth: 1280,
    supportsWebm: false,
  });
  assert.equal(mp4Fallback?.type, 'video/mp4');
});

test('filtering supports category, subcategory, tag, search query, and saved reading list', () => {
  const authorsBySlug = Object.fromEntries(AUTHORS.map((a) => [a.slug, a]));
  const telanganaResults = filterAndSearchArticles(ARTICLES, {
    category: 'telangana',
    authorsBySlug,
  });
  assert.ok(telanganaResults.length >= 1);

  const subResults = filterAndSearchArticles(ARTICLES, {
    category: 'telangana',
    subcategory: 'hyderabad-tech',
    authorsBySlug,
  });
  assert.ok(subResults.length >= 1);

  const tagResults = filterAndSearchArticles(ARTICLES, {
    tagSlug: 'hyderabad',
    authorsBySlug,
  });
  assert.ok(tagResults.length >= 1);

  const savedResults = filterAndSearchArticles(ARTICLES, {
    category: 'saved',
    savedSlugs: [ARTICLES[0].slug],
    authorsBySlug,
  });
  assert.equal(savedResults.length, 1);
  assert.equal(savedResults[0].slug, ARTICLES[0].slug);
});

test('feeds, share URLs, hourly utilities, alerts, and dynamic sitemap all generate valid outputs', () => {
  const siteUrl = 'https://flashnewss.com';
  const rss = formatRssFeed(ARTICLES, AUTHORS, siteUrl);
  assert.ok(rss.includes('<rss version="2.0"'));
  assert.ok(rss.includes('<media:content'));
  assert.ok(rss.includes('rel="hub"'));

  const atom = formatAtomFeed(ARTICLES, AUTHORS, siteUrl);
  assert.ok(atom.includes('<feed xmlns="http://www.w3.org/2005/Atom">'));
  assert.ok(atom.includes('rel="hub"'));

  const jsonFeed = formatJsonFeed(ARTICLES, AUTHORS, siteUrl);
  assert.equal(jsonFeed.version, 'https://jsonfeed.org/version/1.1');
  assert.equal(jsonFeed.items.length, ARTICLES.length);
  assert.ok(jsonFeed.items[0].image.startsWith('https://'));

  const recs = selectDiscoverRecommendedArticles(
    ARTICLES[0],
    ARTICLES,
    new Set([ARTICLES[0].slug]),
    4
  );
  assert.equal(recs.length, 4);
  assert.ok(recs.every((r) => r.slug !== ARTICLES[0].slug));

  const nowMs = Date.parse(ARTICLES[0].datePublished);
  const newsMap = formatNewsSitemap(ARTICLES, siteUrl, nowMs);
  assert.ok(newsMap.includes('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"'));
  assert.ok(newsMap.includes(ARTICLES[0].slug), 'Expected latest timely news article in Google News sitemap');
  assert.equal(newsMap.includes('Complete Beginner'), false, 'Evergreen guide templates must be excluded from Google News sitemap');
  assert.equal(newsMap.includes('<news:keywords>'), false);
  assert.equal(newsMap.includes('<image:caption>'), false);

  const imageMap = formatImageSitemap(ARTICLES, siteUrl);
  assert.ok(imageMap.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
  assert.ok(imageMap.includes('<image:loc>'));

  const articleMap = formatArticleSitemap(ARTICLES, siteUrl);
  assert.ok(articleMap.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'));
  assert.ok(articleMap.includes(`/article/${ARTICLES[0].slug}</loc>`));

  const categoryMap = formatCategorySitemap(ARTICLES, siteUrl);
  assert.ok(categoryMap.includes(`${siteUrl}/category/technology</loc>`));
  assert.ok(categoryMap.includes(`${siteUrl}/category/telangana/hyderabad-tech</loc>`));

  const liveTags = collectAllTags(ARTICLES);
  const topicMap = formatTopicSitemap(ARTICLES, AUTHORS, liveTags, siteUrl);
  assert.ok(topicMap.includes(`${siteUrl}/topics</loc>`));
  assert.ok(topicMap.includes(`${siteUrl}/authors/${AUTHORS[0].slug}</loc>`));
  assert.ok(topicMap.includes(`${siteUrl}/tag/`));

  const indexMap = formatSitemapIndex(siteUrl, '2026-12-06T02:05:00Z');
  assert.ok(indexMap.includes('<sitemapindex'));
  assert.ok(indexMap.includes('/sitemap.xml</loc>'));
  assert.ok(indexMap.includes('/article-sitemap.xml</loc>'));
  assert.ok(indexMap.includes('/category-sitemap.xml</loc>'));
  assert.ok(indexMap.includes('/news-sitemap.xml</loc>'));
  assert.ok(indexMap.includes('/topic-sitemap.xml</loc>'));
  assert.ok(indexMap.includes('/image-sitemap.xml</loc>'));

  const itemList = buildItemListJsonLd(ARTICLES, siteUrl);
  assert.equal(itemList.numberOfItems, ARTICLES.length);

  const share = buildArticleShareUrls(`${siteUrl}/article/test`, 'Test Story');
  assert.ok(share.twitter.includes('twitter.com/intent/tweet'));
  assert.ok(share.linkedin.includes('linkedin.com/sharing/share-offsite'));

  assert.equal(
    slugifyHeadline('Hyderabad Metro Phase II Expands Corridor Across HITEC City!'),
    'hyderabad-metro-phase-ii-expands-corridor-across-hitec-city'
  );
  assert.deepEqual(extractJsonObject('```json\n{"ok":true}\n```'), { ok: true });

  assert.equal(ALL_CATEGORIES.length, 14);
  assert.equal(
    validateAlertSubscriptionInput({
      channels: ['email'],
      email: 'editor@flashnewss.com',
      categories: ['technology', 'telangana'],
      minSeverity: 'high',
    }).valid,
    true
  );
  assert.equal(
    validateBroadcastAlertInput({
      title: 'Hyderabad Metro Phase II Express Link Begins Commercial Service',
      summary: 'Direct rapid transit now connects HITEC City, Financial District, and the international airport.',
      category: 'telangana',
      severity: 'critical',
    }).valid,
    true
  );

  const sampleAlert = {
    id: 'a-1',
    title: 'Test alert headline',
    summary: 'Test alert summary text',
    category: 'telangana' as const,
    severity: 'critical' as const,
    location: 'Hyderabad, Telangana',
    publishedAt: '2026-11-20T00:00:00Z',
    sourceDesk: 'Telangana Desk',
  };
  assert.equal(
    doesAlertMatchSubscription(sampleAlert, {
      clientId: 'c1',
      channels: ['push'],
      categories: ['telangana'],
      minSeverity: 'high',
      active: true,
      createdAt: '2026-11-20T00:00:00Z',
      updatedAt: '2026-11-20T00:00:00Z',
    }),
    true
  );
  assert.equal(
    filterAlertsByPreferences([sampleAlert], ['telangana'], 'high').length,
    1
  );

  const tags = collectAllTags(ARTICLES);
  assert.ok(tags.length >= 20);

  const entries = sitemap();
  const urls = entries.map((e) => e.url);
  assert.equal(urls.length, new Set(urls).size, 'Sitemap URLs must be unique');
  assert.ok(urls.some((u) => u.endsWith('/topics')));
  assert.ok(urls.some((u) => u.endsWith('/editorial-policy')));
  assert.ok(urls.some((u) => u.endsWith('/category/telangana')));
  assert.ok(urls.some((u) => u.endsWith('/category/telangana/hyderabad-tech')));
  assert.ok(urls.some((u) => u.endsWith('/ownership-funding')));
  assert.ok(urls.some((u) => u.endsWith('/corrections-policy')));
  assert.ok(urls.some((u) => u.endsWith('/fact-checking-policy')));
  assert.ok(urls.some((u) => u.endsWith('/cookie-policy')));
  const gate = filterApprovedArticlesForIndexing(ARTICLES);
  assert.equal(
    entries.filter((e) => e.url.includes('/article/')).length,
    gate.approved.length,
    'Sitemap must include every Quality-Gate-approved article and exclude unapproved templates'
  );

  const robotsConfig = robots();
  assert.ok(Array.isArray(robotsConfig.sitemap));
  assert.ok(robotsConfig.sitemap.some((s) => s.endsWith('/sitemap.xml')));
  assert.ok(robotsConfig.sitemap.some((s) => s.endsWith('/news-sitemap.xml')));
  assert.ok(robotsConfig.sitemap.some((s) => s.endsWith('/sitemap-index.xml')));
  assert.ok(!Array.isArray(robotsConfig.rules) && robotsConfig.rules.userAgent === '*');
  assert.equal(robotsConfig.rules.allow, '/');
  assert.ok(Array.isArray(robotsConfig.rules.disallow) && robotsConfig.rules.disallow.includes('/admin'));
  assert.ok(Array.isArray(robotsConfig.rules.disallow) && robotsConfig.rules.disallow.includes('/api/'));
});

test('Google Trends RSS parser, category classifier, and real image validators work accurately', () => {
  assert.equal(parseTrafficCount('500+'), 500);
  assert.equal(parseTrafficCount('20K+'), 20000);
  assert.equal(parseTrafficCount('1.5M+'), 1500000);

  const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
  <rss xmlns:ht="https://trends.google.com/trending/rss" version="2.0">
    <channel>
      <item>
        <title>GTA 6 Online</title>
        <ht:approx_traffic>50K+</ht:approx_traffic>
        <pubDate>Fri, 20 Nov 2026 04:10:00 -0800</pubDate>
        <ht:picture>https://encrypted-tbn0.gstatic.com/images?q=tbn:sample1</ht:picture>
        <ht:picture_source>PCMag</ht:picture_source>
        <ht:news_item>
          <ht:news_item_title>Rockstar Outlines GTA 6 Online Multiplayer Roadmap</ht:news_item_title>
          <ht:news_item_url>https://www.pcmag.com/explainers/gta-6-online</ht:news_item_url>
          <ht:news_item_source>PCMag</ht:news_item_source>
        </ht:news_item>
      </item>
      <item>
        <title>Wordle hint today</title>
        <ht:approx_traffic>10K+</ht:approx_traffic>
        <ht:news_item>
          <ht:news_item_title>Wordle Answer and Clues for November 20</ht:news_item_title>
          <ht:news_item_url>https://example.com/wordle</ht:news_item_url>
          <ht:news_item_source>Daily</ht:news_item_source>
        </ht:news_item>
      </item>
    </channel>
  </rss>`;

  const parsed = parseGoogleTrendsRss(sampleRss, 'IN');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].topic, 'GTA 6 Online');
  assert.equal(parsed[0].approxTraffic, 50000);
  assert.equal(parsed[0].category, 'gaming');
  assert.equal(isEditorialWorthyTrend(parsed[0]), true);
  assert.equal(isEditorialWorthyTrend(parsed[1]), false);

  assert.equal(
    classifyTrendingCategory('Hyderabad AI hub', ['Telangana expands HITEC City campus'], 'IN'),
    'telangana'
  );
  assert.equal(
    classifyTrendingCategory('OpenAI model launch', ['New LLM inference chip'], 'US'),
    'artificial-intelligence'
  );

  const sampleHtml = `
    <html><head>
      <meta property="og:image" content="https://media.example.com/images/facebook-default-wide.jpg" />
      <meta name="twitter:image" content="https://static.dw.com/image/73556408_6.jpg" />
    </head></html>
  `;
  const candidates = extractPressImageCandidatesFromHtml(sampleHtml, 'https://dw.com/story');
  assert.deepEqual(candidates, ['https://static.dw.com/image/73556408_6.jpg']);

  // Binary PNG header (1600x900)
  const pngBuf = Buffer.alloc(24);
  pngBuf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  pngBuf.writeUInt32BE(1600, 16);
  pngBuf.writeUInt32BE(900, 20);
  assert.deepEqual(parseImageDimensions(pngBuf), { width: 1600, height: 900, format: 'png' });

  // Binary JPEG SOF0 header (1280x720)
  const jpgBuf = Buffer.from([
    0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0xd0, 0x05, 0x00, 0x03,
    0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9, 0x00,
  ]);
  assert.deepEqual(parseImageDimensions(jpgBuf), { width: 1280, height: 720, format: 'jpeg' });

  // Binary WebP VP8X header (1440x810 -> encoded as dim - 1)
  const webpBuf = Buffer.alloc(30);
  webpBuf.write('RIFF', 0, 'ascii');
  webpBuf.write('WEBP', 8, 'ascii');
  webpBuf.write('VP8X', 12, 'ascii');
  const wMinus1 = 1440 - 1;
  const hMinus1 = 810 - 1;
  webpBuf[24] = wMinus1 & 0xff;
  webpBuf[25] = (wMinus1 >> 8) & 0xff;
  webpBuf[26] = (wMinus1 >> 16) & 0xff;
  webpBuf[27] = hMinus1 & 0xff;
  webpBuf[28] = (hMinus1 >> 8) & 0xff;
  webpBuf[29] = (hMinus1 >> 16) & 0xff;
  assert.deepEqual(parseImageDimensions(webpBuf), { width: 1440, height: 810, format: 'webp' });
});

test('AdSense & Google Discover readiness invariants: PNG logo, ads.txt, zero future dates, and E-E-A-T schema', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { PUBLICATION } = await import('./site-constants');
  const { buildOrganizationJsonLd } = await import('./discover');

  // 1. Publisher logo must be a valid raster PNG >= 112px height for Google News/Discover
  assert.ok(PUBLICATION.logoUrl.endsWith('.png'), 'Publisher logo must be raster PNG, not SVG');
  assert.ok(PUBLICATION.logoHeight >= 112, 'Publisher logo height must be >= 112px');
  const logoPath = path.join(process.cwd(), 'public', PUBLICATION.logoUrl.replace(/^\//, ''));
  assert.ok(fs.existsSync(logoPath), `Missing publisher PNG logo at ${logoPath}`);
  const logoDims = parseImageDimensions(fs.readFileSync(logoPath));
  assert.deepEqual(logoDims, { width: 600, height: 120, format: 'png' });

  // 2. Verify apple-touch-icon & 192/512 PNG icons exist
  for (const iconFile of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) {
    assert.ok(fs.existsSync(path.join(process.cwd(), 'public', iconFile)), `Missing ${iconFile}`);
  }

  // 3. Verify ads.txt contains valid Google AdSense pub-8935639481468155 authorization
  const adsTxt = fs.readFileSync(path.join(process.cwd(), 'public', 'ads.txt'), 'utf8');
  assert.ok(
    adsTxt.includes('google.com, pub-8935639481468155, DIRECT, f08c47fec0942fa0'),
    'ads.txt must contain verified Google AdSense publisher line'
  );

  // 4. Verify zero future-dated articles and lead Dec 8 story appears in Google News sitemap
  const nowMs = Date.now();
  const futureArticles = ARTICLES.filter((a) => Date.parse(a.datePublished) > nowMs);
  assert.equal(
    futureArticles.length,
    0,
    `Expected 0 future-dated articles, found ${futureArticles.slice(0, 3).map((a) => a.slug).join(', ')}`
  );
  const newsAnchorMs = Date.parse(ARTICLES[0].datePublished);
  const newsXml = formatNewsSitemap(ARTICLES, 'https://flash-newss.vercel.app', newsAnchorMs);
  assert.ok(newsXml.includes(ARTICLES[0].slug), 'Latest flagship story must be in news-sitemap.xml');

  // 5. Verify NewsMediaOrganization JSON-LD carries E-E-A-T policy URLs & PNG logo
  const orgLd = buildOrganizationJsonLd('https://flash-newss.vercel.app');
  assert.equal(orgLd['@type'], 'NewsMediaOrganization');
  assert.equal(orgLd.logo.url, 'https://flash-newss.vercel.app/logo-flash-newss.png');
  assert.equal(orgLd.ownershipFundingInfo, 'https://flash-newss.vercel.app/ownership-funding');
  assert.equal(orgLd.correctionsPolicy, 'https://flash-newss.vercel.app/corrections-policy');
  assert.equal(orgLd.verificationFactCheckingPolicy, 'https://flash-newss.vercel.app/fact-checking-policy');
  assert.equal(orgLd.ethicsPolicy, 'https://flash-newss.vercel.app/editorial-policy');
});

test('Image SEO schemas, image-sitemap hubs, MIME types, and social image alt metadata emit properly', async () => {
  const { buildHubMetadata, detectImageMimeType } = await import('./discover');

  assert.equal(detectImageMimeType('/images/sample.webp?w=1200'), 'image/webp');
  assert.equal(detectImageMimeType('/logo-flash-newss.png'), 'image/png');
  assert.equal(detectImageMimeType('/images/sample.jpg'), 'image/jpeg');

  const lead = ARTICLES[0];
  const author = getAuthorBySlug(lead.authorSlug);
  const articleLd = buildNewsArticleJsonLd(lead, author, 'https://flash-newss.vercel.app');
  assert.equal(articleLd.image[0].name, lead.image.alt);
  assert.equal(articleLd.image[0].description, lead.image.alt);
  assert.equal(articleLd.image[0].acquireLicensePage, 'https://flash-newss.vercel.app/editorial-policy#image-licensing');
  assert.ok(articleLd.mainEntityOfPage.primaryImageOfPage['@id'].endsWith('#primaryimage'));

  const hubMeta = buildHubMetadata({
    title: 'Technology News',
    description: 'Verified technology reporting.',
    canonicalPath: '/category/technology',
    imageUrl: '/images/sample.webp',
    imageAlt: 'High-resolution semiconductor wafer inspection in cleanroom',
    imageWidth: 1600,
    imageHeight: 900,
  });
  const twImages = hubMeta.twitter?.images as { url: string; alt?: string }[];
  assert.equal(twImages[0].alt, 'High-resolution semiconductor wafer inspection in cleanroom');
  const ogImages = hubMeta.openGraph?.images as { type?: string; width?: number }[];
  assert.equal(ogImages[0].type, 'image/webp');
  assert.equal(ogImages[0].width, 1600);

  const imageMap = formatImageSitemap(ARTICLES, 'https://flash-newss.vercel.app');
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/technology</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/education</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/health</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/automotive</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/finance</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/category/automotive/electric-vehicles</loc>'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/about</loc>'));
  assert.ok(imageMap.includes('logo-flash-newss.png'));
  assert.ok(imageMap.includes('<loc>https://flash-newss.vercel.app/smartphones</loc>'));

  const itemList = buildItemListJsonLd(ARTICLES.slice(0, 6), 'https://flash-newss.vercel.app');
  assert.equal(itemList.itemListElement[0].item['@type'], 'NewsArticle');
  assert.equal(itemList.itemListElement[0].item.image['@type'], 'ImageObject');
  assert.equal(itemList.itemListElement[0].item.image.representativeOfPage, true);

  // Strict Sitemaps 0.9 XSD compliance: sitemap.ts must not attach extra properties (e.g. images) that violate child ordering
  const smEntries = sitemap();
  assert.ok(smEntries.length >= 1200);
  for (const entry of smEntries) {
    assert.equal('images' in entry, false, `Unexpected images field in sitemap.ts entry ${entry.url}`);
    assert.ok(entry.url.startsWith('http'));
    assert.ok(!Number.isNaN(Date.parse(String(entry.lastModified))));
  }
});

test('sitemap sharding (50k URLs / 50MB), XML validator, and unpublished/invalid URL filters work reliably', () => {
  assert.equal(SITEMAP_MAX_URLS, 50_000);
  assert.equal(SITEMAP_MAX_BYTES, 50 * 1024 * 1024);

  const siteUrl = 'https://flash-newss.sandya-designs.workers.dev';
  const nowMs = Date.now();
  const sample = ARTICLES.slice(0, 12);

  // Exclude future-dated/unpublished, invalid slug, duplicate slug, and empty image entries
  const dirtyPool = [
    ...sample,
    {
      ...sample[0],
      slug: 'future-scheduled-draft',
      datePublished: new Date(nowMs + 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      ...sample[0],
      slug: 'INVALID SLUG WITH SPACES',
    },
    {
      ...sample[0],
      slug: 'missing-image-article',
      image: { ...sample[0].image, url: '' },
    },
    { ...sample[0] }, // duplicate slug
  ];
  const validOnly = filterValidPublishedArticles(dirtyPool, nowMs);
  assert.equal(validOnly.length, sample.length);

  // Verify URL-count shard splitting and multi-shard <sitemapindex> generation
  const shards = formatArticleSitemapShards(sample, siteUrl, 5);
  assert.equal(shards.length, 3);
  for (const shard of shards) {
    const check = validateSitemapXml(shard);
    assert.equal(check.valid, true, check.errors.join('; '));
    assert.ok(check.locCount <= 5);
  }

  // Verify byte-cap shard splitting works cleanly
  const tinyEntries = sample.map(
    (a) => `  <url>\n    <loc>${siteUrl}/article/${a.slug}</loc>\n  </url>`
  );
  const byteShards = splitUrlsetEntries(tinyEntries, 100, 700);
  assert.ok(byteShards.length > 1, 'Expected byte cap to split entries into multiple shards');

  const multiIndex = formatSitemapIndex(siteUrl, '2026-12-10T07:25:00Z', 3, 2);
  assert.ok(multiIndex.includes(`${siteUrl}/article-sitemap-2.xml</loc>`));
  assert.ok(multiIndex.includes(`${siteUrl}/article-sitemap-3.xml</loc>`));
  assert.ok(multiIndex.includes(`${siteUrl}/news-sitemap-2.xml</loc>`));
  assert.equal(validateSitemapXml(multiIndex).valid, true);

  const recentAnchor = Date.parse(sample[0].datePublished);
  const recentSample = sample.map((a, i) => ({
    ...a,
    datePublished: new Date(recentAnchor - i * 60_000).toISOString(),
  }));
  const newsShards = formatNewsSitemapShards(recentSample, siteUrl, recentAnchor, 5);
  assert.ok(newsShards.length >= 2);
  for (const ns of newsShards) {
    assert.equal(validateSitemapXml(ns).valid, true);
  }

  // Validate all real sitemaps cleanly
  for (const xml of [
    formatArticleSitemap(sample, siteUrl),
    formatCategorySitemap(ARTICLES, siteUrl),
    formatTopicSitemap(ARTICLES, AUTHORS, collectAllTags(ARTICLES), siteUrl),
    formatImageSitemap(sample, siteUrl),
    formatNewsSitemap(sample, siteUrl, Date.parse(sample[0].datePublished)),
  ]) {
    const res = validateSitemapXml(xml);
    assert.equal(res.valid, true, `Expected valid XML, got: ${res.errors.join('; ')}`);
  }

  // Verify XML validator rejects unescaped ampersands & empty urlsets by default, while allowEmpty permits 0-entry 48h news sitemaps
  assert.equal(
    validateSitemapXml('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://flash-newss.sandya-designs.workers.dev/?a=1&b=2</loc></url></urlset>').valid,
    false
  );
  const emptyNewsXml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n</urlset>';
  assert.equal(validateSitemapXml(emptyNewsXml).valid, false);
  assert.equal(validateSitemapXml(emptyNewsXml, { allowEmpty: true }).valid, true);
});



