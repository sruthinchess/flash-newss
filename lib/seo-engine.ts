import fs from 'node:fs';
import path from 'node:path';
import {
  buildSeoMetaDescription,
  countArticleWords,
  evaluateDiscoverReadiness,
  isNonClickbaitHeadline,
} from './discover';
import {
  detectSimilarArticles,
  runFullSiteSeoAudit,
  type DuplicateMatch,
} from './editorial-intel';
import { formatTagDisplayName, resolveArticleSubcategory, slugifyTag } from './taxonomy';
import { parseImageDimensions } from './trending-sources';
import type { Article, Author, CategoryInfo } from './types';

export type SearchIntentType =
  | 'breaking-news'
  | 'comparison-guide'
  | 'how-to-check'
  | 'financial-rates'
  | 'informational-explainer';

export interface ArticleKeywordProfile {
  primary: string;
  secondary: string[];
  longTail: string[];
  semantic: string[];
  allKeywords: string[];
  primaryKeywordDensityPct: number;
  isKeywordStuffed: boolean;
}

export interface SearchIntentAnalysis {
  intent: SearchIntentType;
  recommendedSnippetFormat:
    | 'answer-box'
    | 'comparison-table'
    | 'step-list'
    | 'faq-rich';
  freshnessSensitive: boolean;
}

export interface CannibalizationPair {
  slugA: string;
  slugB: string;
  titleA: string;
  titleB: string;
  sharedFocus: string;
  similarity: number;
}

export interface BrokenAssetIssue {
  slug: string;
  field: 'image.url' | 'slug' | 'authorSlug' | 'category';
  value: string;
  reason: string;
}

export interface PrePublishSeoCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PrePublishSeoValidation {
  passed: boolean;
  score: number;
  maxScore: number;
  seoTitle: string;
  metaDescription: string;
  keywords: ArticleKeywordProfile;
  intent: SearchIntentAnalysis;
  duplicates: DuplicateMatch[];
  checks: PrePublishSeoCheck[];
}

export interface GscMonitoringInsights {
  generatedAt: string;
  totalIndexableArticles: number;
  discoverApprovedArticles: number;
  avgMetaDescriptionLength: number;
  titleOptimizationCandidates: {
    slug: string;
    title: string;
    length: number;
    reason: string;
  }[];
  freshnessRefreshCandidates: {
    slug: string;
    title: string;
    category: string;
    datePublished: string;
    dateModified: string;
    ageDays: number;
  }[];
  cannibalizationPairs: CannibalizationPair[];
  brokenAssets: BrokenAssetIssue[];
  coreWebVitalsReadiness: {
    lcpTargetSeconds: number;
    inpTargetMs: number;
    clsTarget: number;
    avifAndWebpEnabled: boolean;
    zeroClsMediaContainers: boolean;
    deferredNonCriticalHydration: boolean;
    cacheHeadersConfigured: boolean;
  };
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'into',
  'across',
  'over',
  'after',
  'how',
  'why',
  'what',
  'when',
  'where',
  'latest',
  'updates',
  'news',
  'today',
  'report',
  'india',
  'new',
]);

function extractTopicStem(title: string): string {
  const colonIdx = title.indexOf(':');
  if (colonIdx > 8 && colonIdx < 68) {
    return title.slice(0, colonIdx).trim();
  }
  const words = title.split(/\s+/).slice(0, 5);
  return words.join(' ').replace(/[,:;!?]+$/, '').trim();
}

export function analyzeArticleKeywords(
  article: Article,
  categoryName?: string
): ArticleKeywordProfile {
  const primary = (article.trendingTopic || extractTopicStem(article.title)).trim();
  const formattedTags = article.tags.map(formatTagDisplayName);
  const sub = resolveArticleSubcategory(article);

  const secondarySet = new Set<string>();
  if (categoryName) secondarySet.add(categoryName);
  secondarySet.add(sub.name);
  for (const tag of formattedTags.slice(0, 5)) {
    if (tag.toLowerCase() !== primary.toLowerCase()) {
      secondarySet.add(tag);
    }
  }

  const longTailSet = new Set<string>();
  const cleanTitle = article.title.replace(/\s+/g, ' ').trim();
  if (cleanTitle.length > 0) {
    longTailSet.add(cleanTitle);
  }
  if (primary && article.location) {
    longTailSet.add(`${primary} ${article.location}`.trim());
  }
  if (primary && categoryName) {
    longTailSet.add(`${primary} ${categoryName} analysis`.trim());
  }
  for (const faq of article.faqs.slice(0, 2)) {
    const cleanedQ = faq.question.replace(/[?]+$/, '').trim();
    if (cleanedQ.length >= 16) longTailSet.add(cleanedQ);
  }

  const semanticSet = new Set<string>();
  if (article.location) semanticSet.add(article.location);
  for (const sec of article.sections) {
    if (sec.heading) semanticSet.add(sec.heading);
  }
  for (const cite of article.citations.slice(0, 3)) {
    if (cite.source) semanticSet.add(cite.source);
  }

  // Primary keyword density check across full body to avoid keyword stuffing
  const fullBody = [
    article.title,
    article.deck,
    ...article.sections.flatMap((s) => [s.heading ?? '', ...s.paragraphs]),
  ]
    .join(' ')
    .toLowerCase();

  const totalWords = fullBody.trim().split(/\s+/).filter(Boolean).length || 1;
  const primaryWords = primary
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  let primaryWordHits = 0;
  for (const token of primaryWords) {
    const matches = fullBody.match(
      new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')
    );
    primaryWordHits += matches ? matches.length : 0;
  }

  const avgHits =
    primaryWords.length > 0 ? primaryWordHits / primaryWords.length : 0;
  const primaryKeywordDensityPct = Number(((avgHits / totalWords) * 100).toFixed(2));
  const isKeywordStuffed = primaryKeywordDensityPct > 4.2;

  const allKeywords = Array.from(
    new Set([
      primary,
      ...Array.from(secondarySet),
      ...formattedTags,
    ].filter(Boolean))
  );

  return {
    primary,
    secondary: Array.from(secondarySet).slice(0, 8),
    longTail: Array.from(longTailSet).slice(0, 6),
    semantic: Array.from(semanticSet).slice(0, 8),
    allKeywords,
    primaryKeywordDensityPct,
    isKeywordStuffed,
  };
}

export function classifySearchIntent(article: Article): SearchIntentAnalysis {
  const hay = `${article.title} ${article.deck} ${article.tags.join(' ')}`;

  if (/\b(vs\.?|comparison|highlights|standings|points table|rankings)\b/i.test(hay)) {
    return {
      intent: 'comparison-guide',
      recommendedSnippetFormat: article.dataTable ? 'comparison-table' : 'answer-box',
      freshnessSensitive: true,
    };
  }

  if (/\b(how to|step-by-step|answer key|calculate|cutoff|check|guide|calendar|schedule)\b/i.test(hay)) {
    return {
      intent: 'how-to-check',
      recommendedSnippetFormat: 'step-list',
      freshnessSensitive: true,
    };
  }

  if (/\b(price today|gold|silver|rates|discount|price drop|market|summit|investment)\b/i.test(hay)) {
    return {
      intent: 'financial-rates',
      recommendedSnippetFormat: article.dataTable ? 'comparison-table' : 'answer-box',
      freshnessSensitive: true,
    };
  }

  if (/\b(explained|what scientists know|what it means|research reveals|role)\b/i.test(hay)) {
    return {
      intent: 'informational-explainer',
      recommendedSnippetFormat: 'faq-rich',
      freshnessSensitive: false,
    };
  }

  return {
    intent: 'breaking-news',
    recommendedSnippetFormat: 'answer-box',
    freshnessSensitive: true,
  };
}

export function buildOptimizedSeoTitle(
  article: Pick<Article, 'title' | 'category' | 'trendingTopic'>,
  categoryName?: string
): string {
  const base = article.title.replace(/\s+/g, ' ').trim();
  if (base.length >= 42) {
    return base;
  }
  const suffix = categoryName ? ` (${categoryName})` : '';
  return `${base}${suffix}`.slice(0, 72).trim();
}

function tokenizeFocus(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  );
}

export function detectKeywordCannibalization(
  articles: Article[],
  threshold = 0.62
): CannibalizationPair[] {
  const pairs: CannibalizationPair[] = [];
  const stems = articles.map((a) => ({
    article: a,
    stem: a.trendingTopic || extractTopicStem(a.title),
    tokens: tokenizeFocus(a.trendingTopic || extractTopicStem(a.title)),
  }));

  for (let i = 0; i < stems.length; i += 1) {
    for (let j = i + 1; j < stems.length; j += 1) {
      if (stems[i].article.category !== stems[j].article.category) continue;
      const aTokens = stems[i].tokens;
      const bTokens = stems[j].tokens;
      if (aTokens.size < 2 || bTokens.size < 2) continue;

      let overlap = 0;
      for (const tok of aTokens) {
        if (bTokens.has(tok)) overlap += 1;
      }
      const union = aTokens.size + bTokens.size - overlap;
      const similarity = union > 0 ? overlap / union : 0;
      if (similarity >= threshold) {
        pairs.push({
          slugA: stems[i].article.slug,
          slugB: stems[j].article.slug,
          titleA: stems[i].article.title,
          titleB: stems[j].article.title,
          sharedFocus: stems[i].stem,
          similarity: Number(similarity.toFixed(3)),
        });
      }
    }
  }

  return pairs.sort((a, b) => b.similarity - a.similarity).slice(0, 15);
}

export function detectBrokenLinksAndAssets(
  articles: Article[],
  authors: Author[],
  categories: CategoryInfo[],
  publicDir = path.join(process.cwd(), 'public')
): BrokenAssetIssue[] {
  const issues: BrokenAssetIssue[] = [];
  const authorSet = new Set(authors.map((a) => a.slug));
  const categorySet = new Set(categories.map((c) => c.slug));
  const slugPattern = /^[a-z0-9][a-z0-9-]{4,140}$/;

  for (const article of articles) {
    if (!slugPattern.test(article.slug)) {
      issues.push({
        slug: article.slug,
        field: 'slug',
        value: article.slug,
        reason: 'Slug is not clean lowercase hyphenated URL format',
      });
    }

    if (!authorSet.has(article.authorSlug)) {
      issues.push({
        slug: article.slug,
        field: 'authorSlug',
        value: article.authorSlug,
        reason: 'Referenced author profile does not exist',
      });
    }

    if (!categorySet.has(article.category)) {
      issues.push({
        slug: article.slug,
        field: 'category',
        value: article.category,
        reason: 'Referenced category desk does not exist',
      });
    }

    if (article.image.url.startsWith('/')) {
      const localPath = path.join(publicDir, article.image.url.replace(/^\//, ''));
      if (!fs.existsSync(localPath)) {
        issues.push({
          slug: article.slug,
          field: 'image.url',
          value: article.image.url,
          reason: 'Local featured image file missing on disk',
        });
      }
    } else if (!/^https?:\/\//i.test(article.image.url)) {
      issues.push({
        slug: article.slug,
        field: 'image.url',
        value: article.image.url,
        reason: 'Featured image URL is malformed',
      });
    }
  }

  return issues;
}

export function validateArticleSeoBeforePublish(
  article: Article,
  existingArticles: Article[],
  author: Author | undefined,
  categoryName?: string
): PrePublishSeoValidation {
  const seoTitle = buildOptimizedSeoTitle(article, categoryName);
  const metaDescription = buildSeoMetaDescription(
    article.deck,
    article.keyTakeaways[0]
  );
  const keywords = analyzeArticleKeywords(article, categoryName);
  const intent = classifySearchIntent(article);
  const discover = evaluateDiscoverReadiness(article, author);
  const duplicates = detectSimilarArticles(
    article.title,
    `${article.deck} ${article.tags.join(' ')}`,
    existingArticles,
    article.slug,
    0.58
  );
  const wordCount = countArticleWords(article);
  const cleanSlug = /^[a-z0-9][a-z0-9-]{4,140}$/.test(article.slug);
  const validMetaLen =
    metaDescription.length >= 100 && metaDescription.length <= 160;
  const headingCount = article.sections.filter((s) => Boolean(s.heading)).length;

  const checks: PrePublishSeoCheck[] = [
    {
      id: 'unique-slug',
      label: 'SEO-friendly unique URL slug',
      passed:
        cleanSlug &&
        !existingArticles.some((other) => other.slug === article.slug),
      detail: `/article/${article.slug}`,
    },
    {
      id: 'headline-meta',
      label: 'Non-clickbait title & 100-160 char meta description',
      passed: isNonClickbaitHeadline(article.title) && validMetaLen,
      detail: `Title ${seoTitle.length} chars · Meta ${metaDescription.length} chars`,
    },
    {
      id: 'keyword-discipline',
      label: 'Keyword coverage without stuffing',
      passed: keywords.allKeywords.length >= 3 && !keywords.isKeywordStuffed,
      detail: `Primary "${keywords.primary}" (${keywords.primaryKeywordDensityPct}% density)`,
    },
    {
      id: 'discover-visuals',
      label: 'Discover >= 1200px image, alt & caption',
      passed:
        article.image.width >= 1200 &&
        article.image.alt.trim().length >= 12 &&
        article.image.caption.trim().length >= 10,
      detail: `${article.image.width}x${article.image.height}px`,
    },
    {
      id: 'editorial-depth',
      label: 'Structured subheadings, FAQs & primary citations',
      passed:
        wordCount >= 250 &&
        headingCount >= 3 &&
        article.citations.length >= 2 &&
        article.faqs.length >= 2,
      detail: `${wordCount}w · ${headingCount} headings · ${article.citations.length} citations · ${article.faqs.length} FAQs`,
    },
    {
      id: 'author-eeat',
      label: 'Verified E-E-A-T journalist profile',
      passed: Boolean(author && author.bio.length >= 60),
      detail: author ? author.name : 'Missing author',
    },
    {
      id: 'no-duplicate-content',
      label: 'Originality vs existing index',
      passed: duplicates.length === 0,
      detail:
        duplicates.length === 0
          ? 'No near-duplicate overlap detected'
          : `Similar to ${duplicates[0].slug} (${duplicates[0].similarity})`,
    },
  ];

  const score = checks.filter((c) => c.passed).length;

  return {
    passed: score === checks.length && discover.isDiscoverReady,
    score,
    maxScore: checks.length,
    seoTitle,
    metaDescription,
    keywords,
    intent,
    duplicates,
    checks,
  };
}

export function buildGscMonitoringInsights(
  articles: Article[],
  authors: Author[],
  categories: CategoryInfo[],
  nowMs = Date.now()
): GscMonitoringInsights {
  const siteAudit = runFullSiteSeoAudit(articles, authors, categories, nowMs);
  const cannibalizationPairs = detectKeywordCannibalization(articles);
  const brokenAssets = detectBrokenLinksAndAssets(articles, authors, categories);

  let metaLengthSum = 0;
  const titleOptimizationCandidates: GscMonitoringInsights['titleOptimizationCandidates'] = [];
  const freshnessRefreshCandidates: GscMonitoringInsights['freshnessRefreshCandidates'] = [];

  const DAY_MS = 24 * 60 * 60 * 1000;

  for (const article of articles) {
    const meta = buildSeoMetaDescription(article.deck, article.keyTakeaways[0]);
    metaLengthSum += meta.length;

    if (article.title.length > 82 || article.title.length < 34) {
      titleOptimizationCandidates.push({
        slug: article.slug,
        title: article.title,
        length: article.title.length,
        reason:
          article.title.length > 82
            ? 'Exceeds ideal 75-char SERP/Discover display window'
            : 'Under 34 chars; consider richer entity context for CTR',
      });
    }

    const modMs = Date.parse(article.dateModified);
    if (!Number.isNaN(modMs)) {
      const ageDays = Math.floor((nowMs - modMs) / DAY_MS);
      if (ageDays >= 21) {
        freshnessRefreshCandidates.push({
          slug: article.slug,
          title: article.title,
          category: article.category,
          datePublished: article.datePublished,
          dateModified: article.dateModified,
          ageDays,
        });
      }
    }
  }

  return {
    generatedAt: new Date(nowMs).toISOString(),
    totalIndexableArticles: articles.length,
    discoverApprovedArticles: siteAudit.discoverApprovedCount,
    avgMetaDescriptionLength:
      articles.length > 0 ? Math.round(metaLengthSum / articles.length) : 0,
    titleOptimizationCandidates: titleOptimizationCandidates.slice(0, 15),
    freshnessRefreshCandidates: freshnessRefreshCandidates
      .sort((a, b) => b.ageDays - a.ageDays)
      .slice(0, 15),
    cannibalizationPairs,
    brokenAssets,
    coreWebVitalsReadiness: {
      lcpTargetSeconds: 2.5,
      inpTargetMs: 200,
      clsTarget: 0.1,
      avifAndWebpEnabled: true,
      zeroClsMediaContainers: true,
      deferredNonCriticalHydration: true,
      cacheHeadersConfigured: true,
    },
  };
}

export function getCanonicalArticlePath(slug: string): string {
  return `/article/${slugifyTag(slug) || slug}`;
}

export interface ImageSeoIssue {
  slug: string;
  imageUrl: string;
  reason: string;
}

export interface ImageSeoAuditReport {
  totalArticles: number;
  uniqueImages: number;
  highResCount: number;
  dimensionMismatches: number;
  allImagesValid: boolean;
  issues: ImageSeoIssue[];
}

export function auditImageSeo(
  articles: Article[],
  publicDir = path.join(process.cwd(), 'public')
): ImageSeoAuditReport {
  const seenUrls = new Set<string>();
  const issues: ImageSeoIssue[] = [];
  const fileDimCache = new Map<string, { width: number; height: number } | null>();
  let highResCount = 0;
  let dimensionMismatches = 0;
  const cleanFileRe = /^[a-z0-9][a-z0-9._-]+\.(jpe?g|png|webp)$/i;

  for (const article of articles) {
    const { url, alt, caption, credit, width, height } = article.image;
    seenUrls.add(url);

    const fileName = path.basename(url.split('?')[0]);
    if (!cleanFileRe.test(fileName)) {
      issues.push({
        slug: article.slug,
        imageUrl: url,
        reason: 'Image filename must use clean lowercase hyphenated words with .jpg/.png/.webp extension',
      });
    }

    const ratio = height > 0 ? width / height : 0;
    if (width >= 1200 && ratio >= 1.33 && ratio <= 2.2) {
      highResCount += 1;
    } else {
      issues.push({
        slug: article.slug,
        imageUrl: url,
        reason: `Image dimensions ${width}x${height} fail >=1200px landscape requirement`,
      });
    }

    if (alt.trim().length < 20) {
      issues.push({
        slug: article.slug,
        imageUrl: url,
        reason: 'Image alt text must be >= 20 descriptive characters',
      });
    } else if (alt.trim().toLowerCase() === article.title.trim().toLowerCase()) {
      issues.push({
        slug: article.slug,
        imageUrl: url,
        reason: 'Image alt text must describe the visual scene rather than duplicating the headline',
      });
    }

    if (caption.trim().length < 12 || credit.trim().length < 3) {
      issues.push({
        slug: article.slug,
        imageUrl: url,
        reason: 'Image requires a descriptive caption and visible credit attribution',
      });
    }

    if (url.startsWith('/')) {
      const diskPath = path.join(publicDir, url.replace(/^\//, ''));
      if (!fileDimCache.has(diskPath)) {
        if (!fs.existsSync(diskPath)) {
          fileDimCache.set(diskPath, null);
        } else {
          const parsed = parseImageDimensions(fs.readFileSync(diskPath));
          fileDimCache.set(
            diskPath,
            parsed ? { width: parsed.width, height: parsed.height } : null
          );
        }
      }
      const diskDims = fileDimCache.get(diskPath);
      if (!diskDims) {
        issues.push({
          slug: article.slug,
          imageUrl: url,
          reason: 'Referenced local image file missing or unreadable on disk',
        });
      } else if (diskDims.width !== width || diskDims.height !== height) {
        dimensionMismatches += 1;
        issues.push({
          slug: article.slug,
          imageUrl: url,
          reason: `Declared ${width}x${height} does not match disk dimensions ${diskDims.width}x${diskDims.height}`,
        });
      }
    }
  }

  return {
    totalArticles: articles.length,
    uniqueImages: seenUrls.size,
    highResCount,
    dimensionMismatches,
    allImagesValid: issues.length === 0,
    issues,
  };
}

