import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTICLES, AUTHORS, CATEGORIES, getAuthorBySlug, getCategoryBySlug } from './news-data';
import {
  analyzeArticleKeywords,
  auditImageSeo,
  buildGscMonitoringInsights,
  buildOptimizedSeoTitle,
  classifySearchIntent,
  detectBrokenLinksAndAssets,
  detectKeywordCannibalization,
  validateArticleSeoBeforePublish,
} from './seo-engine';
import { buildCategoryCollectionJsonLd, getSiteUrl } from './discover';

test('SEO engine extracts primary, secondary, long-tail, semantic keywords and classifies search intent', () => {
  const sample = ARTICLES[0];
  const cat = getCategoryBySlug(sample.category);
  const kw = analyzeArticleKeywords(sample, cat?.name);
  assert.ok(kw.primary.length > 0);
  assert.ok(kw.secondary.length > 0);
  assert.ok(kw.longTail.length > 0);
  assert.ok(kw.semantic.length > 0);
  assert.equal(kw.isKeywordStuffed, false);

  const intent = classifySearchIntent(sample);
  assert.ok(
    [
      'breaking-news',
      'comparison-guide',
      'how-to-check',
      'financial-rates',
      'informational-explainer',
    ].includes(intent.intent)
  );

  const seoTitle = buildOptimizedSeoTitle(sample, cat?.name);
  assert.ok(seoTitle.length >= 25);
});

test('pre-publish SEO validator and broken asset detector pass across catalog', () => {
  const broken = detectBrokenLinksAndAssets(ARTICLES, AUTHORS, CATEGORIES);
  assert.deepEqual(broken, [], `Expected zero broken assets, found: ${JSON.stringify(broken)}`);

  const candidate = ARTICLES[0];
  const author = getAuthorBySlug(candidate.authorSlug);
  const cat = getCategoryBySlug(candidate.category);
  const validation = validateArticleSeoBeforePublish(
    candidate,
    ARTICLES.slice(1),
    author,
    cat?.name
  );
  assert.equal(validation.passed, true);
  assert.equal(validation.score, validation.maxScore);
});

test('GSC monitoring insights and collection structured data emit clean schemas', () => {
  const insights = buildGscMonitoringInsights(ARTICLES, AUTHORS, CATEGORIES);
  assert.equal(insights.totalIndexableArticles, ARTICLES.length);
  assert.equal(insights.brokenAssets.length, 0);
  assert.equal(insights.coreWebVitalsReadiness.avifAndWebpEnabled, true);

  const siteUrl = getSiteUrl();
  const catSchema = buildCategoryCollectionJsonLd(CATEGORIES[0], ARTICLES.slice(0, 3), siteUrl);
  assert.ok(Array.isArray(catSchema.hasPart));
  assert.equal(catSchema.hasPart[0]['@type'], 'WebPage');

  const cannibals = detectKeywordCannibalization(ARTICLES);
  assert.ok(Array.isArray(cannibals));
});

test('Image SEO audit passes with descriptive alt text, accurate disk dimensions, and high-res photography across catalog', () => {
  const report = auditImageSeo(ARTICLES);
  assert.equal(report.totalArticles, ARTICLES.length);
  assert.equal(report.dimensionMismatches, 0);
  assert.equal(report.highResCount, ARTICLES.length);
  assert.deepEqual(report.issues, []);
  assert.equal(report.allImagesValid, true);
});
