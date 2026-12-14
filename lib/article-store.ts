import fs from 'node:fs';
import path from 'node:path';
import { ARTICLES } from './news-data';
import {
  collectAllTags,
  getArticlesBySubcategory,
  getArticlesByTagSlug,
  resolveArticleSubcategory,
  type TagSummary,
} from './taxonomy';
import type { Article, CategorySlug, SubcategorySlug } from './types';

function normalizeArticleTaxonomy(article: Article): Article {
  const rawCategory = article.category as string;
  let normalizedCategory: CategorySlug =
    rawCategory === 'economy'
      ? 'business'
      : rawCategory === 'climate'
        ? 'world'
        : article.category;

  if (
    normalizedCategory === 'technology' &&
    /\b(ai cluster|photonic|optical interconnect|inference)\b/i.test(
      `${article.slug} ${article.title}`
    )
  ) {
    normalizedCategory = 'artificial-intelligence';
  }

  if (
    normalizedCategory === 'india' &&
    /\b(fc|sc|ifl|isl|football|cricket|sportstar)\b/i.test(
      `${article.slug} ${article.title}`
    )
  ) {
    normalizedCategory = 'sports';
  }

  if (
    normalizedCategory === 'world' &&
    /\b(biopic|cinema|rotten tomatoes|hollywood|box office)\b/i.test(
      `${article.slug} ${article.title} ${article.image.credit}`
    )
  ) {
    normalizedCategory = 'entertainment';
  }

  const base: Article =
    normalizedCategory !== article.category
      ? { ...article, category: normalizedCategory }
      : article;

  const sub = resolveArticleSubcategory(base);
  if (base.subcategory === sub.slug) return base;
  return { ...base, subcategory: sub.slug };
}

export interface HourlyPublishRecord {
  slug: string;
  title: string;
  category: CategorySlug;
  publishedAt: string;
  wordCount: number;
  imageWidth: number;
  imageHeight: number;
  discoverReady: boolean;
  indexedIn: string[];
  trendingQuery?: string;
  trendRegion?: 'US' | 'IN';
  approxTraffic?: string;
  imageSource?: string;
  imageSourceDomain?: string;
  imageCredit?: string;
}

interface PersistedArticlesState {
  generatedArticles: Article[];
  deletedSlugs: string[];
  recentRuns: HourlyPublishRecord[];
  lastPublishedAt: string | null;
  lastAutoIndexedAt?: string | null;
}

const ARTICLES_DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'flash-newss-articles.json')
  : path.join(process.cwd(), '.data', 'generated-articles.json');

export const HOURLY_INTERVAL_MS = 60 * 60 * 1000;
export const MAX_ARTICLES_PER_HOUR = 3;

class ArticleStore {
  private state: PersistedArticlesState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedArticlesState {
    try {
      if (fs.existsSync(ARTICLES_DATA_FILE)) {
        const raw = fs.readFileSync(ARTICLES_DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PersistedArticlesState>;
        return {
          generatedArticles: Array.isArray(parsed.generatedArticles)
            ? parsed.generatedArticles.map(normalizeArticleTaxonomy)
            : [],
          deletedSlugs: Array.isArray(parsed.deletedSlugs)
            ? parsed.deletedSlugs.filter((s): s is string => typeof s === 'string')
            : [],
          recentRuns: Array.isArray(parsed.recentRuns) ? parsed.recentRuns : [],
          lastPublishedAt:
            typeof parsed.lastPublishedAt === 'string'
              ? parsed.lastPublishedAt
              : null,
          lastAutoIndexedAt:
            typeof parsed.lastAutoIndexedAt === 'string'
              ? parsed.lastAutoIndexedAt
              : null,
        };
      }
    } catch {
      // Fallback cleanly to base curated articles
    }
    return {
      generatedArticles: [],
      deletedSlugs: [],
      recentRuns: [],
      lastPublishedAt: null,
      lastAutoIndexedAt: null,
    };
  }

  private persistState() {
    try {
      const dir = path.dirname(ARTICLES_DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempFile = `${ARTICLES_DATA_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(this.state), 'utf-8');
      fs.renameSync(tempFile, ARTICLES_DATA_FILE);
    } catch {
      // Ignore disk errors in restricted runtimes; in-memory state remains authoritative
    }
  }

  getGeneratedArticles(): Article[] {
    // Re-read from disk if another route/worker updated the persisted file
    this.state = this.loadState();
    return this.state.generatedArticles;
  }

  getAllArticles(): Article[] {
    const generated = this.getGeneratedArticles();
    const deleted = new Set(this.state.deletedSlugs);
    const seen = new Set<string>();
    const merged: Article[] = [];

    for (const rawArticle of [...generated, ...ARTICLES]) {
      const article = normalizeArticleTaxonomy(rawArticle);
      if (deleted.has(article.slug)) continue;
      if (seen.has(article.slug)) continue;
      seen.add(article.slug);
      merged.push(article);
    }

    return merged.sort(
      (a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished)
    );
  }

  addGeneratedArticle(article: Article, record: HourlyPublishRecord): Article {
    this.state = this.loadState();
    const normalized = normalizeArticleTaxonomy(article);
    this.state.deletedSlugs = this.state.deletedSlugs.filter(
      (s) => s !== normalized.slug
    );
    const filtered = this.state.generatedArticles.filter(
      (existing) => existing.slug !== normalized.slug
    );
    // Store unlimited articles and publication history without truncation
    this.state.generatedArticles = [normalized, ...filtered];
    this.state.recentRuns = [record, ...this.state.recentRuns];
    this.state.lastPublishedAt = record.publishedAt;
    this.state.lastAutoIndexedAt = record.publishedAt;
    this.persistState();
    return normalized;
  }

  updateArticle(slug: string, patch: Partial<Article>): Article | null {
    this.state = this.loadState();
    const existing = this.getAllArticles().find((a) => a.slug === slug);
    if (!existing) return null;

    const nowIso = new Date().toISOString();
    const updated = normalizeArticleTaxonomy({
      ...existing,
      ...patch,
      slug,
      dateModified: patch.dateModified || nowIso,
      image: patch.image ? { ...existing.image, ...patch.image } : existing.image,
    });

    this.state.deletedSlugs = this.state.deletedSlugs.filter((s) => s !== slug);
    this.state.generatedArticles = [
      updated,
      ...this.state.generatedArticles.filter((a) => a.slug !== slug),
    ];
    this.state.lastAutoIndexedAt = nowIso;
    this.persistState();
    return updated;
  }

  deleteArticle(slug: string): boolean {
    this.state = this.loadState();
    const exists = this.getAllArticles().some((a) => a.slug === slug);
    if (!exists) return false;

    this.state.generatedArticles = this.state.generatedArticles.filter(
      (a) => a.slug !== slug
    );
    if (!this.state.deletedSlugs.includes(slug)) {
      this.state.deletedSlugs = [...this.state.deletedSlugs, slug];
    }
    this.state.lastAutoIndexedAt = new Date().toISOString();
    this.persistState();
    return true;
  }

  markAutoIndexed(timestampIso = new Date().toISOString()) {
    this.state = this.loadState();
    this.state.lastAutoIndexedAt = timestampIso;
    this.persistState();
  }

  getPublishStatus() {
    this.state = this.loadState();
    const all = this.getAllArticles();
    const latestPublishedIso =
      this.state.lastPublishedAt ?? all[0]?.datePublished ?? new Date().toISOString();
    const lastMs = Date.parse(latestPublishedIso);
    const nextScheduledAt = new Date(
      (Number.isNaN(lastMs) ? Date.now() : lastMs) + HOURLY_INTERVAL_MS
    ).toISOString();

    return {
      lastPublishedAt: latestPublishedIso,
      lastAutoIndexedAt: this.state.lastAutoIndexedAt ?? latestPublishedIso,
      nextScheduledAt,
      maxArticlesPerHour: MAX_ARTICLES_PER_HOUR,
      autoIndexEnabled: true,
      storageCapacity: 'unlimited' as const,
      maxStoredArticles: null,
      totalGenerated: this.state.generatedArticles.length,
      totalArticles: all.length,
      recentRuns: this.state.recentRuns.slice(0, 50),
    };
  }
}

declare global {
  var __flashNewssArticleStore: ArticleStore | undefined;
}

export function getArticleStore(): ArticleStore {
  if (!globalThis.__flashNewssArticleStore) {
    globalThis.__flashNewssArticleStore = new ArticleStore();
  }
  return globalThis.__flashNewssArticleStore;
}

export function getAllArticles(): Article[] {
  return getArticleStore().getAllArticles();
}

export function getLiveArticleBySlug(slug: string): Article | undefined {
  return getAllArticles().find((a) => a.slug === slug);
}

export function getLiveArticlesByCategory(slug: CategorySlug): Article[] {
  return getAllArticles().filter((a) => a.category === slug);
}

export function getLiveArticlesBySubcategory(
  category: CategorySlug,
  subcategory: SubcategorySlug
): Article[] {
  return getArticlesBySubcategory(getAllArticles(), category, subcategory);
}

export function getLiveArticlesByTag(tagSlug: string): {
  tagName: string | null;
  articles: Article[];
} {
  return getArticlesByTagSlug(getAllArticles(), tagSlug);
}

export function getAllLiveTags(): TagSummary[] {
  return collectAllTags(getAllArticles());
}

export function getLiveArticlesByAuthor(authorSlug: string): Article[] {
  return getAllArticles().filter((a) => a.authorSlug === authorSlug);
}

export function getLiveLeadArticle(): Article {
  const all = getAllArticles();
  return all[0];
}

export function getLiveTrendingArticles(limit = 10): Article[] {
  const all = getAllArticles();
  const ranked = all.map((article, index) => ({
    ...article,
    trendingRank: index + 1,
  }));
  return ranked.slice(0, limit);
}

export function getLiveRelatedArticles(article: Article, limit = 3): Article[] {
  const all = getAllArticles();
  const sameCategory = all.filter(
    (a) => a.slug !== article.slug && a.category === article.category
  );
  const others = all.filter(
    (a) => a.slug !== article.slug && a.category !== article.category
  );
  return [...sameCategory, ...others].slice(0, limit);
}
