import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ARTICLES, AUTHORS, CATEGORIES, getAuthorBySlug } from './news-data';
import {
  buildCategoryCollectionJsonLd,
  buildHubMetadata,
  buildSeoMetaDescription,
  buildTagCollectionJsonLd,
  countArticleWords,
  evaluateDiscoverReadiness,
  formatNewsSitemap,
  getSiteUrl,
} from './discover';
import { DEFAULT_INDEXNOW_KEY, getIndexNowKey } from './indexnow';
import {
  buildAnswerFirstSummary,
  classifyArticleVerificationStatus,
  detectSimilarArticles,
  isSmartphoneArticle,
  runFullSiteSeoAudit,
  suggestInternalLinks,
} from './editorial-intel';

test('all published articles have unique slugs, valid images on disk, and Discover readiness', () => {
  assert.ok(ARTICLES.length >= 209, `Expected >= 209 articles, got ${ARTICLES.length}`);

  const slugs = new Set<string>();
  const nonDiscover: string[] = [];
  const missingImages: string[] = [];

  for (const article of ARTICLES) {
    assert.ok(!slugs.has(article.slug), `Duplicate slug found: ${article.slug}`);
    slugs.add(article.slug);

    assert.ok(article.image.width >= 1200, `Image width < 1200px for ${article.slug}`);
    const localImgPath = path.join(process.cwd(), 'public', article.image.url.replace(/^\//, ''));
    if (!fs.existsSync(localImgPath)) {
      missingImages.push(`${article.slug} -> ${article.image.url}`);
    }

    const author = getAuthorBySlug(article.authorSlug);
    assert.ok(author, `Missing author ${article.authorSlug} for ${article.slug}`);

    const audit = evaluateDiscoverReadiness(article, author);
    if (!audit.isDiscoverReady) {
      nonDiscover.push(
        `${article.slug} (${audit.wordCount}w): ${audit.checks
          .filter((c) => !c.passed)
          .map((c) => `${c.label}: ${c.detail}`)
          .join('; ')}`
      );
    }

    const meta = buildSeoMetaDescription(article.deck);
    assert.ok(meta.length > 0 && meta.length <= 160, `Meta description > 160 chars for ${article.slug}`);

    const summary = buildAnswerFirstSummary(article);
    assert.ok(summary.length >= 30, `Answer-first summary too short for ${article.slug}`);
  }

  assert.deepEqual(missingImages, [], `Missing image files: ${missingImages.join(', ')}`);
  assert.deepEqual(nonDiscover, [], `Non-Discover-ready articles: ${nonDiscover.join('\n')}`);
});

test('formatNewsSitemap strictly enforces the 48-hour Google News window', () => {
  const now = Date.now();
  const recent = {
    ...ARTICLES[0],
    slug: 'recent-news-test',
    datePublished: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
  };
  const old = {
    ...ARTICLES[1],
    slug: 'old-news-test',
    datePublished: new Date(now - 96 * 60 * 60 * 1000).toISOString(),
  };

  const xml = formatNewsSitemap([recent, old], getSiteUrl(), now);
  assert.ok(xml.includes('recent-news-test'), 'Expected recent (<48h) article in news sitemap');
  assert.ok(!xml.includes('old-news-test'), 'Expected >48h article to be excluded from news sitemap');
});

test('verification status classifies leaks, predictions, rumors, and confirmed reports accurately', () => {
  const iqoo16 = ARTICLES.find(
    (a) => a.slug === 'iqoo-16-india-launch-expected-price-8400mah-battery-gaming-features'
  );
  assert.ok(iqoo16);
  assert.equal(classifyArticleVerificationStatus(iqoo16).status, 'leak');

  const telegram = ARTICLES.find(
    (a) => a.slug === 'telegram-launches-new-news-feed-features-availability-how-it-works'
  );
  assert.ok(telegram);
  assert.equal(classifyArticleVerificationStatus(telegram).status, 'confirmed');

  const rumorSample = classifyArticleVerificationStatus({
    title: 'Unconfirmed Rumor About Upcoming Chipset',
    deck: 'Early speculation tracks an unconfirmed report.',
    tags: ['Rumors'],
  });
  assert.equal(rumorSample.status, 'rumor');
});

test('duplicate detector, internal link suggester, smartphones hub filter, and full-site audit work', () => {
  const dupes = detectSimilarArticles(
    'iQOO 16 India Launch: Expected Price, 8400mAh Battery and Gaming Features',
    'iQOO 16 silicon carbon battery gaming smartphone India price leaks',
    ARTICLES
  );
  assert.ok(dupes.length > 0, 'Expected duplicate detector to catch exact matching topic');
  assert.equal(
    dupes[0].slug,
    'iqoo-16-india-launch-expected-price-8400mah-battery-gaming-features'
  );

  const links = suggestInternalLinks(
    'Android 18 smartphone 2nm processor silicon-carbon battery iQOO 16',
    'technology',
    ARTICLES
  );
  assert.ok(links.length >= 3, 'Expected contextual internal link suggestions');

  const phoneArticles = ARTICLES.filter(isSmartphoneArticle);
  assert.ok(phoneArticles.length >= 25, `Expected rich Smartphones hub cluster, got ${phoneArticles.length}`);

  const audit = runFullSiteSeoAudit(ARTICLES, AUTHORS, CATEGORIES);
  assert.equal(audit.totalArticles, ARTICLES.length);
  const errors = audit.issues.filter((i) => i.severity === 'error');
  assert.deepEqual(errors, [], `Expected 0 critical SEO errors, got: ${JSON.stringify(errors)}`);
  assert.ok(countArticleWords(ARTICLES[0]) >= 500);
});

test('buildHubMetadata emits complete OpenGraph, Twitter, canonical, and robots metadata across hubs', () => {
  const siteUrl = getSiteUrl();
  const lead = ARTICLES[0];

  const indexedMeta = buildHubMetadata({
    title: 'Technology News & Verified Reporting',
    description: CATEGORIES[0].description,
    canonicalPath: `/category/${CATEGORIES[0].slug}`,
    imageUrl: lead.image.url,
    imageAlt: lead.image.alt,
  });

  assert.equal(indexedMeta.alternates?.canonical, `${siteUrl}/category/${CATEGORIES[0].slug}`);
  assert.ok(String(indexedMeta.description ?? '').length <= 160);
  const ogImages = Array.isArray(indexedMeta.openGraph?.images)
    ? indexedMeta.openGraph?.images
    : [];
  assert.ok(ogImages.length > 0, 'Expected openGraph images on hub metadata');
  assert.equal((indexedMeta.twitter as { card?: string })?.card, 'summary_large_image');
  assert.equal((indexedMeta.robots as { index?: boolean })?.index, true);

  const thinTagMeta = buildHubMetadata({
    title: 'Single Report Topic — Topic Coverage',
    description: 'Verified international reporting on Flash Newss.',
    canonicalPath: '/tag/single-topic',
    index: false,
  });
  assert.equal((thinTagMeta.robots as { index?: boolean })?.index, false);

  const authorMeta = buildHubMetadata({
    title: `${AUTHORS[0].name} — ${AUTHORS[0].role}`,
    description: AUTHORS[0].bio,
    canonicalPath: `/authors/${AUTHORS[0].slug}`,
    ogType: 'profile',
    imageUrl: lead.image.url,
  });
  assert.equal((authorMeta.openGraph as { type?: string })?.type, 'profile');
  assert.ok(String(authorMeta.description ?? '').length <= 160);

  const catJsonLd = buildCategoryCollectionJsonLd(CATEGORIES[0], [lead], siteUrl);
  assert.ok(catJsonLd.primaryImageOfPage?.url, 'Expected primaryImageOfPage on Category CollectionPage JSON-LD');
  assert.equal(catJsonLd.dateModified, lead.dateModified);

  const tagJsonLd = buildTagCollectionJsonLd('AI', 'ai', [lead], siteUrl);
  assert.ok(tagJsonLd.primaryImageOfPage?.url, 'Expected primaryImageOfPage on Tag CollectionPage JSON-LD');
});

test('IndexNow static verification file matches configured key and Dec 7 articles get contextual internal links', () => {
  const key = getIndexNowKey();
  assert.equal(key, DEFAULT_INDEXNOW_KEY);
  const keyFilePath = path.join(process.cwd(), 'public', `${key}.txt`);
  assert.ok(fs.existsSync(keyFilePath), `Expected public/${key}.txt to exist`);
  assert.equal(fs.readFileSync(keyFilePath, 'utf8').trim(), key);

  const target = ARTICLES[0];
  const links = suggestInternalLinks(
    `${target.title} ${target.deck} ${target.tags.join(' ')}`,
    target.category,
    ARTICLES,
    target.slug,
    3
  );
  assert.ok(links.length > 0, `Expected contextual internal links for ${target.slug}`);
  assert.ok(links.every((l) => l.slug !== target.slug));
});
