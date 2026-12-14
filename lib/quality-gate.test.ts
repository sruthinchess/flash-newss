import assert from 'node:assert/strict';
import test from 'node:test';
import { ARTICLES, AUTHORS, CATEGORIES } from './news-data';
import { DEC8_TRENDS_DISCOVER_A_ARTICLES } from './news-data-dec8-trends-discover-a';
import { DEC8_TRENDS_DISCOVER_B_ARTICLES } from './news-data-dec8-trends-discover-b';
import { DEC8_LIVE_TRENDING_WAVE2_ARTICLES } from './news-data-dec8-live-trending-wave2';
import { DEC8_TRENDING_TECH_ARTICLES } from './news-data-dec8-trending-tech';
import { DEC8_GOOGLE_NEWS_DISCOVER_ARTICLES } from './news-data-dec8-google-news-discover';
import {
  buildDuplicatePrefixSet,
  evaluateArticleQualityGate,
  filterApprovedArticlesForIndexing,
  isFormulaicTemplateArticle,
  resolveArticleEffectiveStatus,
  validateExternalCitationUrls,
} from './quality-gate';
import {
  containsUnsafeMarkup,
  createAdminSessionToken,
  isSafeImageReference,
  isSafePublicHttpUrl,
  safeTimingEqual,
  sanitizePlainText,
  verifyAdminPasscode,
  verifyAdminSessionToken,
} from './admin-auth';
import type { Article } from './types';

function cloneArticle(base: Article, overrides: Partial<Article>): Article {
  return {
    ...base,
    ...overrides,
    image: {
      ...base.image,
      ...(overrides.image ?? {}),
    },
  };
}

test('all 57 new December 8 Trends, Technology, Google News & Discover articles achieve 11/11 Quality Gate approval', () => {
  const newBatch = [
    ...DEC8_GOOGLE_NEWS_DISCOVER_ARTICLES,
    ...DEC8_TRENDING_TECH_ARTICLES,
    ...DEC8_LIVE_TRENDING_WAVE2_ARTICLES,
    ...DEC8_TRENDS_DISCOVER_A_ARTICLES,
    ...DEC8_TRENDS_DISCOVER_B_ARTICLES,
  ];
  assert.equal(newBatch.length, 57);

  const dupSet = buildDuplicatePrefixSet(ARTICLES);
  for (const article of newBatch) {
    const report = evaluateArticleQualityGate(article, {
      existingArticles: ARTICLES,
      authors: AUTHORS,
      categories: CATEGORIES,
      duplicatePrefixSet: dupSet,
      checkSimilarCorpus: true,
    });
    assert.equal(
      report.automatedDecision,
      'approved',
      `Article "${article.slug}" failed Quality Gate: ${report.flagReasons.join(' | ')}`
    );
    assert.equal(
      report.score,
      11,
      `Article "${article.slug}" scored ${report.score}/11 (${report.wordCount} words): ${report.flagReasons.join(' | ')}`
    );
    assert.equal(report.indexable, true);
    assert.equal(report.adEligible, true);
  }
});

test('Quality Gate holds formulaic templates for human review and excludes them from indexing/ads', () => {
  const sampleTemplate = ARTICLES.find((a) => isFormulaicTemplateArticle(a));
  assert.ok(sampleTemplate, 'Expected legacy formulaic template entry in corpus for non-destructive audit test');

  const dupSet = buildDuplicatePrefixSet(ARTICLES);
  const report = evaluateArticleQualityGate(sampleTemplate!, {
    existingArticles: ARTICLES,
    authors: AUTHORS,
    categories: CATEGORIES,
    duplicatePrefixSet: dupSet,
    checkSimilarCorpus: false,
  });

  assert.equal(report.automatedDecision, 'needs-human-review');
  assert.equal(report.indexable, false);
  assert.equal(report.adEligible, false);

  const status = resolveArticleEffectiveStatus(sampleTemplate!, dupSet, null);
  assert.equal(status.effectiveDecision, 'needs-human-review');
  assert.equal(status.indexable, false);
  assert.equal(status.adEligible, false);

  const approvedOverride = resolveArticleEffectiveStatus(sampleTemplate!, dupSet, 'approved');
  assert.equal(approvedOverride.effectiveDecision, 'approved');
  assert.equal(approvedOverride.indexable, true);
});

test('Quality Gate strictly rejects AdSense policy violations and cannot be overridden to approved', () => {
  const lead = ARTICLES[0];
  const violating = cloneArticle(lead, {
    slug: 'policy-test-miracle-cure-claim-2026',
    title: 'Investigative Test Story Containing Prohibited Deceptive Financial Claim',
    sections: [
      {
        heading: 'Prohibited Copy Section',
        paragraphs: [
          'This test case simulates a prohibited guaranteed 1000% return investment scheme and <script>alert(1)</script> injection attempt across editorial text.',
          ...lead.sections[1].paragraphs,
        ],
      },
      ...lead.sections.slice(1),
    ],
  });

  const dupSet = buildDuplicatePrefixSet(ARTICLES);
  const report = evaluateArticleQualityGate(violating, {
    existingArticles: ARTICLES,
    authors: AUTHORS,
    categories: CATEGORIES,
    duplicatePrefixSet: dupSet,
    checkSimilarCorpus: false,
  });

  assert.equal(report.automatedDecision, 'rejected');
  assert.equal(report.indexable, false);
  assert.equal(report.adEligible, false);

  const forcedOverride = resolveArticleEffectiveStatus(violating, dupSet, 'approved');
  assert.equal(forcedOverride.effectiveDecision, 'rejected');
  assert.equal(forcedOverride.indexable, false);
  assert.equal(forcedOverride.adEligible, false);
});

test('filterApprovedArticlesForIndexing separates approved reporting from unapproved archive entries', () => {
  const gate = filterApprovedArticlesForIndexing(ARTICLES);
  assert.ok(gate.approved.length >= 1100);
  assert.ok(gate.flaggedCount >= 400);
  assert.equal(gate.rejectedCount, 0);
  assert.equal(
    gate.approved.some((a) => isFormulaicTemplateArticle(a)),
    false,
    'Approved indexing pool must not contain unedited formulaic templates'
  );
});

test('security helpers guard against SSRF targets, XSS payloads, path traversal, and invalid tokens', () => {
  assert.equal(isSafePublicHttpUrl('https://www.reuters.com/world/'), true);
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1:3000/api/articles'), false);
  assert.equal(isSafePublicHttpUrl('http://localhost/admin'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicHttpUrl('http://10.0.0.5/internal'), false);
  assert.equal(isSafePublicHttpUrl('javascript:alert(1)'), false);

  assert.deepEqual(
    validateExternalCitationUrls([
      'https://pib.gov.in/release',
      'http://127.0.0.1/secret',
    ]),
    ['http://127.0.0.1/secret']
  );

  assert.equal(isSafeImageReference('/images/dec8-td-world-eu-india-brussels.jpg'), true);
  assert.equal(isSafeImageReference('/images/../../etc/passwd'), false);
  assert.equal(isSafeImageReference('javascript:alert(1)'), false);

  assert.equal(containsUnsafeMarkup('Normal verified reporting paragraph.'), false);
  assert.equal(containsUnsafeMarkup('<script>fetch("/")</script>'), true);
  assert.equal(containsUnsafeMarkup('Click here javascript:void(0)'), true);
  assert.equal(containsUnsafeMarkup('<img onerror=alert(1)>'), true);

  assert.equal(sanitizePlainText('  Hello \u0000  World  '), 'Hello World');
  assert.equal(safeTimingEqual('token-abc', 'token-abc'), true);
  assert.equal(safeTimingEqual('token-abc', 'token-abd'), false);

  const prevSecret = process.env.STUDIO_ADMIN_PASSCODE;
  process.env.STUDIO_ADMIN_PASSCODE = 'test-unit-admin-passcode-2026';
  try {
    assert.equal(verifyAdminPasscode('test-unit-admin-passcode-2026'), true);
    assert.equal(verifyAdminPasscode('wrong-passcode'), false);

    const token = createAdminSessionToken(60_000);
    assert.equal(verifyAdminSessionToken(token), true);
    assert.equal(verifyAdminSessionToken(`${token}tampered`), false);
    assert.equal(verifyAdminSessionToken(undefined), false);
  } finally {
    if (prevSecret === undefined) {
      delete process.env.STUDIO_ADMIN_PASSCODE;
    } else {
      process.env.STUDIO_ADMIN_PASSCODE = prevSecret;
    }
  }
});
