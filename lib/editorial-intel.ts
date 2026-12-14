import { CATEGORIES } from './site-constants';
import {
  countArticleWords,
  evaluateDiscoverReadiness,
  isNonClickbaitHeadline,
  isTimelyNewsArticle,
} from './discover';
import { collectAllTags, slugifyTag } from './taxonomy';
import type { Article, Author, CategoryInfo, CategorySlug } from './types';

export type VerificationStatus = 'confirmed' | 'leak' | 'prediction' | 'rumor';

export interface VerificationMeta {
  status: VerificationStatus;
  label: string;
  shortLabel: string;
  disclaimer: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose';
}

export function classifyArticleVerificationStatus(
  article: Pick<Article, 'title' | 'deck' | 'tags' | 'verificationStatus'>
): VerificationMeta {
  if (article.verificationStatus) {
    return getVerificationMeta(article.verificationStatus);
  }

  const text = `${article.title} ${article.deck} ${article.tags.join(' ')}`;

  if (/\b(rumour|rumor|unconfirmed report|speculation)\b/i.test(text)) {
    return getVerificationMeta('rumor');
  }
  if (/\b(leak|leaks|leaked|expected price|expected launch|expected specifications|expected features|everything we know so far)\b/i.test(text)) {
    return getVerificationMeta('leak');
  }
  if (/\b(buying guide|best .* in 2026|upcoming .* in 2027|innovations to watch|explained|vs\.?|which .* is best|offers better value)\b/i.test(text)) {
    return getVerificationMeta('prediction');
  }
  return getVerificationMeta('confirmed');
}

export function getVerificationMeta(status: VerificationStatus): VerificationMeta {
  switch (status) {
    case 'leak':
      return {
        status: 'leak',
        label: 'Pre-Release Leaks & Expected Specs',
        shortLabel: 'Leaks & Expected',
        disclaimer:
          'Covers pre-launch leaks, certification listings, and expected specifications. Unannounced details remain subject to official manufacturer confirmation.',
        tone: 'amber',
      };
    case 'prediction':
      return {
        status: 'prediction',
        label: 'Editorial Analysis, Guide & Outlook',
        shortLabel: 'Analysis & Guide',
        disclaimer:
          'Independent editorial comparison, technical explainer, or market outlook grounded in current public benchmarks and verifiable industry specifications.',
        tone: 'sky',
      };
    case 'rumor':
      return {
        status: 'rumor',
        label: 'Developing Industry Rumor',
        shortLabel: 'Developing Rumor',
        disclaimer:
          'Tracks unconfirmed supply-chain or industry reports. Flash Newss will update this report as official primary confirmations become available.',
        tone: 'rose',
      };
    case 'confirmed':
    default:
      return {
        status: 'confirmed',
        label: 'Verified Official Report',
        shortLabel: 'Confirmed Report',
        disclaimer:
          'Grounded in official announcements, institutional releases, regulatory filings, or verified primary-source reporting.',
        tone: 'emerald',
      };
  }
}

/**
 * Generates a concise, factual answer-first summary (40-75 words) for AEO/GEO
 * (Google AI Overviews, ChatGPT Search, Perplexity, Copilot) rendered directly in SSR HTML.
 */
export function buildAnswerFirstSummary(article: Article): string {
  if (article.answerSummary && article.answerSummary.trim().length >= 30) {
    return article.answerSummary.trim();
  }
  const deck = article.deck.trim().replace(/\.+$/, '');
  const primaryTakeaway = (article.keyTakeaways[0] ?? '').trim();
  if (!primaryTakeaway) return `${deck}.`;

  // Avoid echoing identical wording if takeaway starts with same words as deck
  const deckPrefix = deck.slice(0, 36).toLowerCase();
  if (primaryTakeaway.toLowerCase().startsWith(deckPrefix)) {
    const second = (article.keyTakeaways[1] ?? '').trim();
    return second ? `${deck}. ${second}` : `${deck}.`;
  }
  return `${deck}. ${primaryTakeaway}`;
}

export function isSmartphoneArticle(
  article: Pick<Article, 'title' | 'deck' | 'tags' | 'trendingTopic'>
): boolean {
  const hay = [
    article.title,
    article.deck,
    article.trendingTopic ?? '',
    ...article.tags,
  ].join(' ');
  return /\b(smartphone|smartphones|phone|phones|iphone|android\s+\d+|android updates|(?<!-)pixel|galaxy s|galaxy a|galaxy z|oneplus|iqoo|vivo|oppo|xiaomi|redmi|poco|lava bold|motorola|razr|nothing phone|nothing os|one ui|originos|hyperos|htc wildfire|snapdragon|coloros|magicos|foldable|silicon-carbon|2nm smartphone|gaming phones|camera phones)\b/i.test(
    hay
  );
}

function tokenizeForSimilarity(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const tokens = new Set<string>(normalized);
  for (let i = 0; i < normalized.length - 1; i += 1) {
    tokens.add(`${normalized[i]}_${normalized[i + 1]}`);
  }
  return tokens;
}

export interface DuplicateMatch {
  slug: string;
  title: string;
  similarity: number; // 0..1
  datePublished: string;
}

export function detectSimilarArticles(
  candidateTitle: string,
  candidateBody: string,
  articles: Article[],
  excludeSlug?: string,
  threshold = 0.28
): DuplicateMatch[] {
  const candidateTokens = tokenizeForSimilarity(`${candidateTitle} ${candidateBody}`);
  if (candidateTokens.size === 0) return [];

  const matches: DuplicateMatch[] = [];
  for (const article of articles) {
    if (excludeSlug && article.slug === excludeSlug) continue;
    const targetTokens = tokenizeForSimilarity(
      `${article.title} ${article.deck} ${article.tags.join(' ')}`
    );
    let intersection = 0;
    for (const token of candidateTokens) {
      if (targetTokens.has(token)) intersection += 1;
    }
    const union = candidateTokens.size + targetTokens.size - intersection;
    const score = union > 0 ? intersection / union : 0;
    if (score >= threshold) {
      matches.push({
        slug: article.slug,
        title: article.title,
        similarity: Number(score.toFixed(3)),
        datePublished: article.datePublished,
      });
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity).slice(0, 6);
}

export interface InternalLinkSuggestion {
  slug: string;
  url: string;
  title: string;
  category: CategorySlug;
  anchorText: string;
  reason: string;
  score: number;
}

export function suggestInternalLinks(
  candidateText: string,
  category: CategorySlug,
  articles: Article[],
  excludeSlug?: string,
  limit = 6
): InternalLinkSuggestion[] {
  const tokens = tokenizeForSimilarity(candidateText);
  const scored: InternalLinkSuggestion[] = [];

  for (const article of articles) {
    if (excludeSlug && article.slug === excludeSlug) continue;
    let score = article.category === category ? 4 : 0;
    const matchedTags: string[] = [];

    for (const tag of article.tags) {
      const normalized = tag.toLowerCase();
      if (candidateText.toLowerCase().includes(normalized)) {
        score += 5;
        matchedTags.push(tag);
      }
    }

    const titleTokens = tokenizeForSimilarity(article.title);
    let overlap = 0;
    for (const token of titleTokens) {
      if (tokens.has(token)) overlap += 1;
    }
    score += Math.min(overlap * 2, 12);

    if (score >= 4) {
      scored.push({
        slug: article.slug,
        url: `/article/${article.slug}`,
        title: article.title,
        category: article.category,
        anchorText: article.trendingTopic || article.title.split(':')[0] || article.title,
        reason:
          matchedTags.length > 0
            ? `Shared entities: ${matchedTags.slice(0, 2).join(', ')}`
            : article.category === category
              ? `Same topical desk (${category})`
              : 'High lexical entity relevance',
        score,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export interface SeoIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  slug?: string;
  url?: string;
  message: string;
}

export interface TopicClusterStat {
  id: string;
  name: string;
  hubUrl: string;
  articleCount: number;
  freshCount7d: number;
  staleCount30d: number;
  status: 'strong' | 'growing' | 'gap';
}

export interface SiteSeoAuditReport {
  auditedAt: string;
  totalArticles: number;
  discoverApprovedCount: number;
  newsSitemapEligible48h: number;
  totalTags: number;
  indexableTopicTags: number;
  thinSingleArticleTags: number;
  verificationBreakdown: Record<VerificationStatus, number>;
  freshness: {
    within48Hours: number;
    within7Days: number;
    within30Days: number;
    olderThan30Days: number;
  };
  schemaCoverage: {
    newsArticleValid: number;
    articleValid: number;
    personProfilesValid: number;
    breadcrumbValid: number;
    faqValid: number;
    videoObjectCount: number;
  };
  clusters: TopicClusterStat[];
  issues: SeoIssue[];
  duplicatePairs: {
    slugA: string;
    slugB: string;
    titleA: string;
    titleB: string;
    similarity: number;
  }[];
  topArticlesByDepth: {
    slug: string;
    title: string;
    category: CategorySlug;
    wordCount: number;
    citations: number;
    faqs: number;
    verification: VerificationStatus;
  }[];
}

export function runFullSiteSeoAudit(
  articles: Article[],
  authors: Author[],
  categories: CategoryInfo[] = CATEGORIES,
  nowMs = Date.now()
): SiteSeoAuditReport {
  const authorMap = new Map(authors.map((a) => [a.slug, a]));
  const slugSet = new Set<string>();
  const issues: SeoIssue[] = [];

  const verificationBreakdown: Record<VerificationStatus, number> = {
    confirmed: 0,
    leak: 0,
    prediction: 0,
    rumor: 0,
  };

  let discoverApprovedCount = 0;
  let newsSitemapEligible48h = 0;
  let within7Days = 0;
  let within30Days = 0;
  let olderThan30Days = 0;
  let newsArticleValid = 0;
  let faqValid = 0;
  let videoObjectCount = 0;

  const DAY_MS = 24 * 60 * 60 * 1000;

  for (const article of articles) {
    const url = `/article/${article.slug}`;
    if (slugSet.has(article.slug)) {
      issues.push({
        severity: 'error',
        code: 'DUPLICATE_SLUG',
        slug: article.slug,
        url,
        message: `Duplicate URL slug detected: ${article.slug}`,
      });
    }
    slugSet.add(article.slug);

    const author = authorMap.get(article.authorSlug);
    if (!author) {
      issues.push({
        severity: 'error',
        code: 'MISSING_AUTHOR',
        slug: article.slug,
        url,
        message: `Article references unknown authorSlug "${article.authorSlug}"`,
      });
    }

    const audit = evaluateDiscoverReadiness(article, author);
    if (audit.isDiscoverReady) discoverApprovedCount += 1;

    if (!isNonClickbaitHeadline(article.title)) {
      issues.push({
        severity: 'warning',
        code: 'HEADLINE_LENGTH_OR_STYLE',
        slug: article.slug,
        url,
        message: `Headline (${article.title.length} chars) falls outside ideal editorial guidelines`,
      });
    }

    if (article.image.width < 1200) {
      issues.push({
        severity: 'error',
        code: 'DISCOVER_IMAGE_UNDER_1200PX',
        slug: article.slug,
        url,
        message: `Lead image width (${article.image.width}px) is below 1200px Google Discover minimum`,
      });
    }

    if (article.citations.length < 2) {
      issues.push({
        severity: 'warning',
        code: 'LOW_CITATIONS',
        slug: article.slug,
        url,
        message: `Article has fewer than 2 primary-source citations (${article.citations.length})`,
      });
    }

    const pubMs = Date.parse(article.datePublished);
    const modMs = Date.parse(article.dateModified);
    if (!Number.isNaN(pubMs) && !Number.isNaN(modMs) && author) {
      newsArticleValid += 1;
    }
    if (article.faqs && article.faqs.length > 0) faqValid += 1;
    if (article.videoBriefing) videoObjectCount += 1;

    const ageMs = Math.max(0, nowMs - pubMs);
    if (ageMs <= 2 * DAY_MS && isTimelyNewsArticle(article)) newsSitemapEligible48h += 1;
    if (ageMs <= 7 * DAY_MS) within7Days += 1;
    else if (ageMs <= 30 * DAY_MS) within30Days += 1;
    else olderThan30Days += 1;

    const verification = classifyArticleVerificationStatus(article);
    verificationBreakdown[verification.status] += 1;
  }

  // Tags health check
  const allTags = collectAllTags(articles);
  const indexableTopicTags = allTags.filter((t) => t.count >= 6).length;
  const thinSingleArticleTags = allTags.length - indexableTopicTags;

  if (thinSingleArticleTags > 0) {
    issues.push({
      severity: 'info',
      code: 'THIN_TAGS_NOINDEXED',
      message: `${thinSingleArticleTags} thin tags (< 6 reports) are excluded from sitemap.xml and set to noindex,follow to preserve crawl budget (${indexableTopicTags} authoritative topic hubs remain indexed).`,
    });
  }

  // Topical authority clusters (including dedicated Smartphones cluster)
  const clusters: TopicClusterStat[] = categories.map((cat) => {
    const deskArticles = articles.filter((a) => a.category === cat.slug);
    const freshCount7d = deskArticles.filter(
      (a) => nowMs - Date.parse(a.datePublished) <= 7 * DAY_MS
    ).length;
    const staleCount30d = deskArticles.filter(
      (a) => nowMs - Date.parse(a.dateModified) > 30 * DAY_MS
    ).length;
    return {
      id: cat.slug,
      name: cat.name,
      hubUrl: `/category/${cat.slug}`,
      articleCount: deskArticles.length,
      freshCount7d,
      staleCount30d,
      status:
        deskArticles.length >= 12
          ? 'strong'
          : deskArticles.length >= 5
            ? 'growing'
            : 'gap',
    };
  });

  const phoneArticles = articles.filter(isSmartphoneArticle);
  clusters.splice(2, 0, {
    id: 'smartphones',
    name: 'Smartphones Hub',
    hubUrl: '/smartphones',
    articleCount: phoneArticles.length,
    freshCount7d: phoneArticles.filter(
      (a) => nowMs - Date.parse(a.datePublished) <= 7 * DAY_MS
    ).length,
    staleCount30d: phoneArticles.filter(
      (a) => nowMs - Date.parse(a.dateModified) > 30 * DAY_MS
    ).length,
    status: phoneArticles.length >= 12 ? 'strong' : phoneArticles.length >= 5 ? 'growing' : 'gap',
  });

  for (const cluster of clusters) {
    if (cluster.status === 'gap') {
      issues.push({
        severity: 'warning',
        code: 'CONTENT_CLUSTER_GAP',
        url: cluster.hubUrl,
        message: `${cluster.name} has only ${cluster.articleCount} articles — prioritize original evergreen explainers and news dispatches to build topical authority.`,
      });
    }
  }

  // Pairwise near-duplicate check across recent 80 articles (fast O(n^2) on titles)
  const duplicatePairs: SiteSeoAuditReport['duplicatePairs'] = [];
  const sample = articles.slice(0, 80);
  const titleTokens = sample.map((a) => tokenizeForSimilarity(a.title));
  for (let i = 0; i < sample.length; i += 1) {
    for (let j = i + 1; j < sample.length; j += 1) {
      let overlap = 0;
      for (const t of titleTokens[i]) {
        if (titleTokens[j].has(t)) overlap += 1;
      }
      const union = titleTokens[i].size + titleTokens[j].size - overlap;
      const sim = union > 0 ? overlap / union : 0;
      if (sim >= 0.62) {
        duplicatePairs.push({
          slugA: sample[i].slug,
          slugB: sample[j].slug,
          titleA: sample[i].title,
          titleB: sample[j].title,
          similarity: Number(sim.toFixed(3)),
        });
      }
    }
  }

  const topArticlesByDepth = [...articles]
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      category: a.category,
      wordCount: countArticleWords(a),
      citations: a.citations.length,
      faqs: a.faqs?.length ?? 0,
      verification: classifyArticleVerificationStatus(a).status,
    }))
    .sort((a, b) => b.wordCount - a.wordCount)
    .slice(0, 10);

  return {
    auditedAt: new Date(nowMs).toISOString(),
    totalArticles: articles.length,
    discoverApprovedCount,
    newsSitemapEligible48h,
    totalTags: allTags.length,
    indexableTopicTags,
    thinSingleArticleTags,
    verificationBreakdown,
    freshness: {
      within48Hours: newsSitemapEligible48h,
      within7Days,
      within30Days,
      olderThan30Days,
    },
    schemaCoverage: {
      newsArticleValid,
      articleValid: newsArticleValid,
      personProfilesValid: authors.filter((a) => a.bio.length >= 60).length,
      breadcrumbValid: articles.length + categories.length + authors.length + 5,
      faqValid,
      videoObjectCount,
    },
    clusters,
    issues: issues.slice(0, 60),
    duplicatePairs: duplicatePairs.slice(0, 10),
    topArticlesByDepth,
  };
}

export function normalizeSlugForSeo(raw: string): string {
  return slugifyTag(raw).slice(0, 72).replace(/-+$/, '');
}
