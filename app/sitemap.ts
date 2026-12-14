import type { MetadataRoute } from 'next';
import { AUTHORS, CATEGORIES } from '@/lib/news-data';
import { getAllArticles, getAllLiveTags } from '@/lib/article-store';
import { resolveArticleSubcategory, slugifyTag, SUBCATEGORIES } from '@/lib/taxonomy';
import {
  filterValidPublishedArticles,
  getSiteUrl,
  isTimelyNewsArticle,
} from '@/lib/discover';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 300;

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved } = filterApprovedArticlesForIndexing(
    getAllArticles(),
    overrides
  );
  const articles = [...filterValidPublishedArticles(approved)].sort((a, b) => {
    const aTimely = isTimelyNewsArticle(a) ? 1 : 0;
    const bTimely = isTimelyNewsArticle(b) ? 1 : 0;
    if (aTimely !== bTimely) return bTimely - aTimely;
    return Date.parse(b.dateModified) - Date.parse(a.dateModified);
  });
  const latestMod = articles[0]?.dateModified ?? new Date().toISOString();
  const tags = getAllLiveTags();

  // Single O(N) pass to compute latest dateModified per category, subcategory, author, and tag
  const maxCategoryDate = new Map<string, string>();
  const maxSubcategoryDate = new Map<string, string>();
  const maxAuthorDate = new Map<string, string>();
  const maxTagDate = new Map<string, string>();

  const updateMaxDate = (map: Map<string, string>, key: string, iso: string) => {
    const existing = map.get(key);
    if (!existing || Date.parse(iso) > Date.parse(existing)) {
      map.set(key, iso);
    }
  };

  for (const article of articles) {
    updateMaxDate(maxCategoryDate, article.category, article.dateModified);
    const subSlug = resolveArticleSubcategory(article).slug;
    updateMaxDate(maxSubcategoryDate, subSlug, article.dateModified);
    updateMaxDate(maxAuthorDate, article.authorSlug, article.dateModified);
    for (const rawTag of article.tags) {
      const tSlug = slugifyTag(rawTag);
      if (tSlug) updateMaxDate(maxTagDate, tSlug, article.dateModified);
    }
  }

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: latestMod,
      changeFrequency: 'hourly',
      priority: 1,
    },
    {
      url: `${siteUrl}/archive`,
      lastModified: latestMod,
      changeFrequency: 'hourly',
      priority: 0.95,
    },
    {
      url: `${siteUrl}/stories`,
      lastModified: latestMod,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/topics`,
      lastModified: latestMod,
      changeFrequency: 'daily',
      priority: 0.85,
    },
    {
      url: `${siteUrl}/smartphones`,
      lastModified: latestMod,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/authors`,
      lastModified: latestMod,
      changeFrequency: 'weekly',
      priority: 0.78,
    },
    {
      url: `${siteUrl}/engineering-guide`,
      lastModified: latestMod,
      changeFrequency: 'weekly',
      priority: 0.75,
    },
    {
      url: `${siteUrl}/editorial-policy`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/fact-checking-policy`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${siteUrl}/corrections-policy`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${siteUrl}/ownership-funding`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'yearly',
      priority: 0.45,
    },
    {
      url: `${siteUrl}/cookie-policy`,
      lastModified: '2026-12-08T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.45,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: '2026-11-19T00:00:00Z',
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${siteUrl}/disclaimer`,
      lastModified: '2026-12-06T00:00:00Z',
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  // Prioritize timely breaking news ahead of evergreen reference guides for faster Googlebot & Discover crawl
  const articlePages: MetadataRoute.Sitemap = articles.map((article) => {
    const timely = isTimelyNewsArticle(article);
    return {
      url: `${siteUrl}/article/${article.slug}`,
      lastModified: article.dateModified,
      changeFrequency: timely ? 'hourly' : 'monthly',
      priority: timely
        ? article.featuredTier === 'lead'
          ? 0.98
          : article.featuredTier === 'secondary'
            ? 0.94
            : 0.9
        : 0.55,
    };
  });

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.filter((cat) =>
    maxCategoryDate.has(cat.slug)
  ).map((cat) => ({
    url: `${siteUrl}/category/${cat.slug}`,
    lastModified: maxCategoryDate.get(cat.slug) ?? latestMod,
    changeFrequency: 'hourly',
    priority: 0.85,
  }));

  const subcategoryPages: MetadataRoute.Sitemap = SUBCATEGORIES.filter((sub) =>
    maxSubcategoryDate.has(sub.slug)
  ).map((sub) => ({
    url: `${siteUrl}/category/${sub.parent}/${sub.slug}`,
    lastModified: maxSubcategoryDate.get(sub.slug) ?? latestMod,
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const authorPages: MetadataRoute.Sitemap = AUTHORS.map((author) => ({
    url: `${siteUrl}/authors/${author.slug}`,
    lastModified: maxAuthorDate.get(author.slug) ?? '2026-12-01T00:00:00Z',
    changeFrequency: 'daily',
    priority: 0.72,
  }));

  // Only include authoritative topic hubs (>= 6 reports) in sitemap.xml to prevent thin-page crawl bloat
  const tagPages: MetadataRoute.Sitemap = tags
    .filter((tag) => tag.count >= 6)
    .map((tag) => ({
      url: `${siteUrl}/tag/${tag.slug}`,
      lastModified: maxTagDate.get(tag.slug) ?? latestMod,
      changeFrequency: 'daily',
      priority: 0.72,
    }));

  // Strict canonical deduplication guard
  const deduped = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of [
    ...staticPages,
    ...articlePages,
    ...categoryPages,
    ...subcategoryPages,
    ...authorPages,
    ...tagPages,
  ]) {
    if (!deduped.has(entry.url)) {
      deduped.set(entry.url, entry);
    }
  }

  return Array.from(deduped.values());
}
