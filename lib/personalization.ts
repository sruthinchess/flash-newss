import type { ArticleCardSummary, CategorySlug } from './types';

export interface ReadingHistoryEntry {
  slug: string;
  title: string;
  category: CategorySlug;
  readAt: string;
}

export const MAX_READING_HISTORY = 40;

export function recordReadingHistoryEntry(
  history: ReadingHistoryEntry[],
  entry: ReadingHistoryEntry,
  maxItems = MAX_READING_HISTORY
): ReadingHistoryEntry[] {
  const cleanSlug = entry.slug.trim();
  if (!cleanSlug) return history;
  const filtered = history.filter((item) => item.slug !== cleanSlug);
  return [{ ...entry, slug: cleanSlug }, ...filtered].slice(0, maxItems);
}

export function buildCategoryAffinityMap(
  followedCategories: CategorySlug[],
  history: ReadingHistoryEntry[],
  savedSlugs: string[],
  articlesBySlug: Map<string, Pick<ArticleCardSummary, 'category'>>
): Record<string, number> {
  const weights: Record<string, number> = {};

  for (const cat of followedCategories) {
    weights[cat] = (weights[cat] ?? 0) + 50;
  }

  history.slice(0, 15).forEach((entry, index) => {
    const recencyBoost = Math.max(4, 18 - index);
    weights[entry.category] = (weights[entry.category] ?? 0) + recencyBoost;
  });

  for (const slug of savedSlugs.slice(0, 20)) {
    const article = articlesBySlug.get(slug);
    if (article) {
      weights[article.category] = (weights[article.category] ?? 0) + 12;
    }
  }

  return weights;
}

export function scorePersonalizedArticles<T extends ArticleCardSummary>(
  articles: T[],
  followedCategories: CategorySlug[],
  history: ReadingHistoryEntry[],
  savedSlugs: string[] = []
): T[] {
  if (followedCategories.length === 0 && history.length === 0 && savedSlugs.length === 0) {
    return articles;
  }

  const bySlug = new Map<string, T>();
  for (const item of articles) {
    bySlug.set(item.slug, item);
  }

  const affinity = buildCategoryAffinityMap(
    followedCategories,
    history,
    savedSlugs,
    bySlug
  );
  const recentReadSet = new Set(history.slice(0, 4).map((h) => h.slug));

  const scored = articles.map((article, index) => {
    const deskScore = affinity[article.category] ?? 0;
    const trendingBoost =
      typeof article.trendingRank === 'number'
        ? Math.max(2, 24 - article.trendingRank)
        : 0;
    const recencyScore = Math.max(0, 30 - index * 0.15);
    const alreadyReadPenalty = recentReadSet.has(article.slug) ? -18 : 0;
    const totalScore = deskScore + trendingBoost + recencyScore + alreadyReadPenalty;

    return { article, totalScore, index };
  });

  scored.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    return a.index - b.index;
  });

  return scored.map((entry) => entry.article);
}
