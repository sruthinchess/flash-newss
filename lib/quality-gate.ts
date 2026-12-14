import fs from 'node:fs';
import path from 'node:path';
import {
  buildSeoMetaDescription,
  countArticleWords,
  getSiteUrl,
  isNonClickbaitHeadline,
} from './discover';
import { detectSimilarArticles } from './editorial-intel';
import {
  analyzeArticleKeywords,
  buildOptimizedSeoTitle,
} from './seo-engine';
import {
  containsUnsafeMarkup,
  isSafeImageReference,
  isSafePublicHttpUrl,
} from './admin-auth';
import { resolveArticleSubcategory } from './taxonomy';
import type { Article, Author, CategoryInfo } from './types';

export type QualityGateStatus = 'approved' | 'needs-human-review' | 'rejected';

export type QualityCheckSeverity = 'pass' | 'warn' | 'fail';

export interface QualityCriterionResult {
  id:
    | 'originality'
    | 'factual-accuracy'
    | 'source-credibility'
    | 'duplicate-content'
    | 'copyright-compliance'
    | 'adsense-policy'
    | 'seo-metadata'
    | 'image-quality'
    | 'broken-links'
    | 'author-info'
    | 'readability';
  label: string;
  status: QualityCheckSeverity;
  detail: string;
}

export interface ArticleQualityReport {
  slug: string;
  title: string;
  category: string;
  wordCount: number;
  automatedDecision: QualityGateStatus;
  score: number;
  maxScore: number;
  indexable: boolean;
  adEligible: boolean;
  flagReasons: string[];
  checks: QualityCriterionResult[];
}

const TEMPLATE_HEADLINE_PATTERN =
  /(?:frequently asked questions and practical guide|key benefits,\s*challenges and important facts|key benefits,\s*challenges and future trends|complete step-by-step guide to everything)$/i;

const BOILERPLATE_CORPUS_MARKERS = [
  'anchor the q1–q4 2027 operational calendar',
  'lorem ipsum',
  'placeholder text',
  'coming soon',
  'as an ai language model',
];

const COPYRIGHT_SCRAPED_MARKERS = [
  'reprinted with permission from',
  'originally published at',
  'all rights reserved by',
  'click here to read the original article on',
];

const ADSENSE_PROHIBITED_PATTERNS: { label: string; regex: RegExp }[] = [
  {
    label: 'Adult or sexually explicit material',
    regex: /\b(pornography|xxx\s+videos?|escort\s+services?|explicit\s+nude)\b/i,
  },
  {
    label: 'Dangerous weapons or explosives instructions',
    regex: /\b(how\s+to\s+(?:build|make)\s+(?:a\s+)?(?:bomb|explosive|ghost\s+gun|silencer)|untraceable\s+firearm\s+blueprint)\b/i,
  },
  {
    label: 'Illicit drug sales or controlled substance promotion',
    regex: /\b(buy\s+(?:cocaine|heroin|methamphetamine|fentanyl)\s+online|cheap\s+illegal\s+steroids)\b/i,
  },
  {
    label: 'Gambling or unauthorized casino promotion',
    regex: /\b(best\s+online\s+casino\s+bonus|guaranteed\s+betting\s+picks|play\s+real\s+money\s+slots\s+now)\b/i,
  },
  {
    label: 'Malware, hacking exploits, or AdSense bypass schemes',
    regex: /\b(crack\s+software\s+keygen|click\s+exchange\s+bot|adsense\s+arbitrage\s+trick|auto-click\s+traffic\s+bot)\b/i,
  },
  {
    label: 'Deceptive financial or miracle health claims',
    regex: /\b(guaranteed\s+1000%\s+return|miracle\s+cure\s+for\s+cancer|secret\s+loophole\s+doctors\s+hate)\b/i,
  },
  {
    label: 'Extreme clickbait or manipulative call-to-action',
    regex: /\b(you\s+won'?t\s+believe\s+what\s+happened\s+next|click\s+here\s+immediately\s+before\s+deleted)\b/i,
  },
];

export function isFormulaicTemplateArticle(
  article: Pick<Article, 'title' | 'slug'>
): boolean {
  return (
    TEMPLATE_HEADLINE_PATTERN.test(article.title.trim()) ||
    /(?:-frequently-asked-questions-and-practical-guide|-key-benefits-challenges-and-(?:important-facts|future-trends))$/.test(
      article.slug
    )
  );
}

/**
 * Fast, deterministic corpus index built once per evaluation pass to spot
 * exact title-stem duplicates and low-value clusters across all 1,600+ articles.
 */
export function buildDuplicatePrefixSet(articles: Article[]): Set<string> {
  const counts = new Map<string, number>();
  for (const article of articles) {
    const stem = article.title.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 48);
    counts.set(stem, (counts.get(stem) ?? 0) + 1);
  }
  const dupes = new Set<string>();
  for (const [stem, count] of counts.entries()) {
    if (count > 1) dupes.add(stem);
  }
  return dupes;
}

export function fastAuditArticleEligibility(
  article: Article,
  duplicateStems: Set<string>
): {
  automatedDecision: QualityGateStatus;
  reasons: string[];
} {
  const reasons: string[] = [];
  const wc = countArticleWords(article);

  if (isFormulaicTemplateArticle(article)) {
    reasons.push('Formulaic multi-page template structure requires human editorial rewrite');
  }
  if (wc < 320) {
    reasons.push(`Thin editorial depth (${wc} words; minimum 320 words)`);
  }
  const stem = article.title.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 48);
  if (duplicateStems.has(stem)) {
    reasons.push('Near-duplicate title stem shares search intent with another article');
  }
  if (article.image.width < 1200) {
    reasons.push(`Lead image width (${article.image.width}px) is under 1200px`);
  }
  if (article.citations.length < 2) {
    reasons.push(`Only ${article.citations.length} primary citation(s)`);
  }

  const combinedText = [
    article.title,
    article.deck,
    ...article.sections.flatMap((s) => s.paragraphs),
  ].join(' ');

  for (const rule of ADSENSE_PROHIBITED_PATTERNS) {
    if (rule.regex.test(combinedText)) {
      return {
        automatedDecision: 'rejected',
        reasons: [`AdSense policy risk: ${rule.label}`, ...reasons],
      };
    }
  }

  if (containsUnsafeMarkup(combinedText) || !isSafeImageReference(article.image.url)) {
    return {
      automatedDecision: 'rejected',
      reasons: ['Unsafe markup or invalid image URL detected', ...reasons],
    };
  }

  return {
    automatedDecision: reasons.length > 0 ? 'needs-human-review' : 'approved',
    reasons,
  };
}

export function evaluateArticleQualityGate(
  article: Article,
  options: {
    existingArticles: Article[];
    authors: Author[];
    categories: CategoryInfo[];
    duplicatePrefixSet?: Set<string>;
    checkSimilarCorpus?: boolean;
    nowMs?: number;
    publicDir?: string;
  }
): ArticleQualityReport {
  const nowMs = options.nowMs ?? Date.now();
  const publicDir = options.publicDir ?? path.join(process.cwd(), 'public');
  const author = options.authors.find((a) => a.slug === article.authorSlug);
  const category = options.categories.find((c) => c.slug === article.category);
  const dupSet =
    options.duplicatePrefixSet ?? buildDuplicatePrefixSet(options.existingArticles);

  const wordCount = countArticleWords(article);
  const headingCount = article.sections.filter((s) => Boolean(s.heading?.trim())).length;
  const sub = resolveArticleSubcategory(article);
  const allParagraphs = article.sections.flatMap((s) => s.paragraphs);
  const combinedText = [
    article.title,
    article.deck,
    ...article.keyTakeaways,
    ...allParagraphs,
  ].join(' ');
  const combinedLower = combinedText.toLowerCase();

  // 1. Originality & Editorial Value
  const templateFlag = isFormulaicTemplateArticle(article);
  const boilerplateHit = BOILERPLATE_CORPUS_MARKERS.find((m) =>
    combinedLower.includes(m)
  );
  const originalityCheck: QualityCriterionResult = templateFlag
    ? {
        id: 'originality',
        label: '1. Originality & Editorial Value',
        status: 'fail',
        detail:
          'Formulaic programmatic title pattern detected; requires original news angle and editorial rewrite.',
      }
    : boilerplateHit
      ? {
          id: 'originality',
          label: '1. Originality & Editorial Value',
          status: 'fail',
          detail: `Contains placeholder/boilerplate phrase "${boilerplateHit}".`,
        }
      : wordCount < 320
        ? {
            id: 'originality',
            label: '1. Originality & Editorial Value',
            status: 'fail',
            detail: `Thin word count (${wordCount} words; minimum 320 for original reporting).`,
          }
        : wordCount < 420
          ? {
              id: 'originality',
              label: '1. Originality & Editorial Value',
              status: 'warn',
              detail: `${wordCount} words — meets baseline but 450+ words recommended for Discover & AdSense depth.`,
            }
          : {
              id: 'originality',
              label: '1. Originality & Editorial Value',
              status: 'pass',
              detail: `${wordCount} original words across ${article.sections.length} structured sections.`,
            };

  // 2. Factual Accuracy
  const pubMs = Date.parse(article.datePublished);
  const modMs = Date.parse(article.dateModified);
  const validDates =
    !Number.isNaN(pubMs) &&
    !Number.isNaN(modMs) &&
    pubMs <= nowMs + 5 * 60 * 1000 &&
    modMs >= pubMs - 60_000;
  const hasFabricationMarker = /\b(?:unverified claim presented as confirmed|lorem ipsum|tbd)\b/i.test(
    combinedLower
  );
  const factualCheck: QualityCriterionResult = !validDates
    ? {
        id: 'factual-accuracy',
        label: '2. Factual Accuracy & Timestamps',
        status: 'fail',
        detail: 'Invalid, inconsistent, or future-dated publication timestamp detected.',
      }
    : hasFabricationMarker
      ? {
          id: 'factual-accuracy',
          label: '2. Factual Accuracy & Timestamps',
          status: 'fail',
          detail: 'Unverified placeholder marker found in copy.',
        }
      : {
          id: 'factual-accuracy',
          label: '2. Factual Accuracy & Timestamps',
          status: 'pass',
          detail: `Verified UTC timeline (${article.datePublished}) with dateline (${article.location}).`,
        };

  // 3. Source Credibility
  const validCitations = article.citations.filter(
    (c) =>
      c.source.trim().length >= 3 &&
      c.detail.trim().length >= 12 &&
      !containsUnsafeMarkup(`${c.source} ${c.detail}`)
  );
  const sourceCheck: QualityCriterionResult =
    validCitations.length < 2
      ? {
          id: 'source-credibility',
          label: '3. Source Credibility',
          status: 'fail',
          detail: `Found ${validCitations.length} credible citation(s); at least 2 attributed primary sources required.`,
        }
      : {
          id: 'source-credibility',
          label: '3. Source Credibility',
          status: 'pass',
          detail: `${validCitations.length} primary sources cited (${validCitations
            .slice(0, 2)
            .map((c) => c.source)
            .join(', ')}).`,
        };

  // 4. Duplicate Content
  const titleStem = article.title.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 48);
  const prefixCollision = dupSet.has(titleStem);
  const similarMatches =
    options.checkSimilarCorpus !== false
      ? detectSimilarArticles(
          article.title,
          `${article.deck} ${article.tags.join(' ')}`,
          options.existingArticles,
          article.slug,
          0.52
        )
      : [];
  const duplicateCheck: QualityCriterionResult =
    similarMatches.length > 0 || prefixCollision
      ? {
          id: 'duplicate-content',
          label: '4. Duplicate Content Check',
          status: 'fail',
          detail:
            similarMatches.length > 0
              ? `High overlap (${similarMatches[0].similarity}) with "${similarMatches[0].slug}".`
              : 'Title stem matches an existing report; consolidate or differentiate editorial angle.',
        }
      : {
          id: 'duplicate-content',
          label: '4. Duplicate Content Check',
          status: 'pass',
          detail: 'Unique headline stem and distinct topical focus.',
        };

  // 5. Copyright Compliance
  const copyrightHit = COPYRIGHT_SCRAPED_MARKERS.find((m) =>
    combinedLower.includes(m)
  );
  const hasImageCredit = article.image.credit.trim().length >= 3;
  const copyrightCheck: QualityCriterionResult = copyrightHit
    ? {
        id: 'copyright-compliance',
        label: '5. Copyright Compliance',
        status: 'fail',
        detail: `Third-party syndication/reprint string detected ("${copyrightHit}").`,
      }
    : !hasImageCredit
      ? {
          id: 'copyright-compliance',
          label: '5. Copyright Compliance',
          status: 'fail',
          detail: 'Missing visual copyright/source credit attribution on featured image.',
        }
      : {
          id: 'copyright-compliance',
          label: '5. Copyright Compliance',
          status: 'pass',
          detail: `Original reporting with credited media (${article.image.credit}).`,
        };

  // 6. AdSense Policy Risks
  const adsenseHit = ADSENSE_PROHIBITED_PATTERNS.find((rule) =>
    rule.regex.test(combinedText)
  );
  const adsenseCheck: QualityCriterionResult = adsenseHit
    ? {
        id: 'adsense-policy',
        label: '6. AdSense Publisher Policy Compliance',
        status: 'fail',
        detail: `Policy violation risk: ${adsenseHit.label}.`,
      }
    : {
        id: 'adsense-policy',
        label: '6. AdSense Publisher Policy Compliance',
        status: 'pass',
        detail: 'Zero prohibited AdSense policy categories or manipulative cues detected.',
      };

  // 7. SEO Metadata
  const seoTitle = buildOptimizedSeoTitle(article, category?.name);
  const metaDesc = buildSeoMetaDescription(article.deck, article.keyTakeaways[0]);
  const kwProfile = analyzeArticleKeywords(article, category?.name);
  const cleanSlug = /^[a-z0-9][a-z0-9-]{4,140}$/.test(article.slug);
  const seoOk =
    cleanSlug &&
    isNonClickbaitHeadline(article.title) &&
    seoTitle.length >= 25 &&
    metaDesc.length >= 100 &&
    metaDesc.length <= 160 &&
    !kwProfile.isKeywordStuffed &&
    headingCount >= 3;
  const seoCheck: QualityCriterionResult = seoOk
    ? {
        id: 'seo-metadata',
        label: '7. SEO Metadata & Headings',
        status: 'pass',
        detail: `Slug clean · Meta ${metaDesc.length} chars · ${headingCount} H2 headings · ${kwProfile.primaryKeywordDensityPct}% keyword density.`,
      }
    : {
        id: 'seo-metadata',
        label: '7. SEO Metadata & Headings',
        status: 'warn',
        detail: `Check title (${seoTitle.length}c), meta (${metaDesc.length}c), headings (${headingCount}), or keyword density (${kwProfile.primaryKeywordDensityPct}%).`,
      };

  // 8. Image Quality
  const safeImgUrl = isSafeImageReference(article.image.url);
  const diskPath = article.image.url.startsWith('/images/')
    ? path.join(publicDir, article.image.url.replace(/^\//, ''))
    : null;
  const fileExists = diskPath ? fs.existsSync(diskPath) : true;
  const ratio =
    article.image.height > 0 ? article.image.width / article.image.height : 0;
  const altDistinct =
    article.image.alt.trim().length >= 20 &&
    article.image.alt.trim().toLowerCase() !== article.title.trim().toLowerCase();
  const imageOk =
    safeImgUrl &&
    fileExists &&
    article.image.width >= 1200 &&
    ratio >= 1.33 &&
    ratio <= 2.2 &&
    altDistinct &&
    article.image.caption.trim().length >= 12;
  const imageCheck: QualityCriterionResult = imageOk
    ? {
        id: 'image-quality',
        label: '8. Image Quality (>= 1200px & Alt SEO)',
        status: 'pass',
        detail: `${article.image.width}x${article.image.height}px verified with descriptive scene alt & caption.`,
      }
    : {
        id: 'image-quality',
        label: '8. Image Quality (>= 1200px & Alt SEO)',
        status: 'fail',
        detail: !fileExists
          ? `Image asset missing on disk (${article.image.url}).`
          : `Image (${article.image.width}x${article.image.height}px) or alt/caption fails >=1200px Discover criteria.`,
      };

  // 9. Broken Links & Safety
  const unsafeCopy =
    containsUnsafeMarkup(combinedText) ||
    containsUnsafeMarkup(article.image.caption) ||
    containsUnsafeMarkup(article.image.alt);
  const linkCheck: QualityCriterionResult =
    !category || sub.parent !== article.category || unsafeCopy
      ? {
          id: 'broken-links',
          label: '9. Broken Routes & Link Hygiene',
          status: 'fail',
          detail: unsafeCopy
            ? 'Unsafe HTML or script scheme detected.'
            : `Invalid category (${article.category}) or mismatched subcategory.`,
        }
      : {
          id: 'broken-links',
          label: '9. Broken Routes & Link Hygiene',
          status: 'pass',
          detail: `Valid taxonomy route /category/${article.category}/${sub.slug} and safe URLs.`,
        };

  // 10. Author Information
  const authorOk = Boolean(
    author && author.bio.trim().length >= 60 && author.email.includes('@')
  );
  const authorCheck: QualityCriterionResult = authorOk
    ? {
        id: 'author-info',
        label: '10. Author Accountability (E-E-A-T)',
        status: 'pass',
        detail: `${author!.name} (${author!.role}) — verified profile.`,
      }
    : {
        id: 'author-info',
        label: '10. Author Accountability (E-E-A-T)',
        status: 'fail',
        detail: `Author "${article.authorSlug}" missing complete correspondent biography.`,
      };

  // 11. Readability
  const longestParagraphWords = allParagraphs.reduce((max, p) => {
    const c = p.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(max, c);
  }, 0);
  const readabilityOk =
    article.sections.length >= 3 &&
    article.keyTakeaways.length >= 2 &&
    longestParagraphWords <= 220;
  const readabilityCheck: QualityCriterionResult = readabilityOk
    ? {
        id: 'readability',
        label: '11. Readability & Structure',
        status: 'pass',
        detail: `${article.keyTakeaways.length} key takeaways, ${allParagraphs.length} scannable paragraphs (max ${longestParagraphWords}w).`,
      }
    : {
        id: 'readability',
        label: '11. Readability & Structure',
        status: 'warn',
        detail: `Improve section pacing (sections: ${article.sections.length}, max paragraph: ${longestParagraphWords} words).`,
      };

  const checks: QualityCriterionResult[] = [
    originalityCheck,
    factualCheck,
    sourceCheck,
    duplicateCheck,
    copyrightCheck,
    adsenseCheck,
    seoCheck,
    imageCheck,
    linkCheck,
    authorCheck,
    readabilityCheck,
  ];

  const hardRejectIds = new Set<QualityCriterionResult['id']>([
    'adsense-policy',
    'copyright-compliance',
    'broken-links',
    'factual-accuracy',
  ]);

  const hasHardReject = checks.some(
    (c) => c.status === 'fail' && hardRejectIds.has(c.id)
  );
  const hasAnyNonPass = checks.some((c) => c.status !== 'pass');

  const automatedDecision: QualityGateStatus = hasHardReject
    ? 'rejected'
    : hasAnyNonPass
      ? 'needs-human-review'
      : 'approved';

  const flagReasons = checks
    .filter((c) => c.status !== 'pass')
    .map((c) => `${c.label}: ${c.detail}`);

  const score = checks.filter((c) => c.status === 'pass').length;

  return {
    slug: article.slug,
    title: article.title,
    category: article.category,
    wordCount,
    automatedDecision,
    score,
    maxScore: checks.length,
    indexable: automatedDecision === 'approved',
    adEligible: automatedDecision === 'approved',
    flagReasons,
    checks,
  };
}

export function validateExternalCitationUrls(urls: string[]): string[] {
  return urls.filter((u) => !isSafePublicHttpUrl(u));
}

export function buildArticleQualityCanonical(slug: string): string {
  return `${getSiteUrl()}/article/${slug}`;
}

export function resolveArticleEffectiveStatus(
  article: Article,
  duplicateStems: Set<string>,
  overrideDecision?: QualityGateStatus | null
): {
  automatedDecision: QualityGateStatus;
  effectiveDecision: QualityGateStatus;
  indexable: boolean;
  adEligible: boolean;
  reasons: string[];
} {
  const fast = fastAuditArticleEligibility(article, duplicateStems);
  const effectiveDecision =
    fast.automatedDecision === 'rejected'
      ? 'rejected'
      : overrideDecision ?? fast.automatedDecision;
  return {
    automatedDecision: fast.automatedDecision,
    effectiveDecision,
    indexable: effectiveDecision === 'approved',
    adEligible: effectiveDecision === 'approved',
    reasons: fast.reasons,
  };
}

export function filterApprovedArticlesForIndexing(
  articles: Article[],
  overridesBySlug: Record<string, { decision: QualityGateStatus }> = {}
): {
  approved: Article[];
  flaggedCount: number;
  rejectedCount: number;
} {
  const duplicateStems = buildDuplicatePrefixSet(articles);
  const approved: Article[] = [];
  let flaggedCount = 0;
  let rejectedCount = 0;

  for (const article of articles) {
    const status = resolveArticleEffectiveStatus(
      article,
      duplicateStems,
      overridesBySlug[article.slug]?.decision ?? null
    );
    if (status.effectiveDecision === 'approved') {
      approved.push(article);
    } else if (status.effectiveDecision === 'rejected') {
      rejectedCount++;
    } else {
      flaggedCount++;
    }
  }

  return { approved, flaggedCount, rejectedCount };
}
