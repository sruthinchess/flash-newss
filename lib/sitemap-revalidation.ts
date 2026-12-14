import { revalidatePath } from 'next/cache';

export interface RevalidationTargetArticle {
  slug: string;
  category: string;
  authorSlug: string;
  subcategory?: string;
}

export function revalidateAllSitemapsAndHubs(
  affectedArticles: RevalidationTargetArticle[] = []
) {
  try {
    const staticPaths = [
      '/',
      '/archive',
      '/topics',
      '/stories',
      '/smartphones',
      '/authors',
      '/sitemap-index.xml',
      '/sitemap_index.xml',
      '/sitemap.xml',
      '/article-sitemap.xml',
      '/article_sitemap.xml',
      '/category-sitemap.xml',
      '/category_sitemap.xml',
      '/topic-sitemap.xml',
      '/topic_sitemap.xml',
      '/news-sitemap.xml',
      '/news_sitemap.xml',
      '/image-sitemap.xml',
      '/image_sitemap.xml',
      '/feed.xml',
      '/atom.xml',
      '/feed.json',
    ];

    for (const p of staticPaths) {
      revalidatePath(p);
    }

    for (const item of affectedArticles) {
      revalidatePath(`/article/${item.slug}`);
      revalidatePath(`/category/${item.category}`);
      if (item.subcategory) {
        revalidatePath(`/category/${item.category}/${item.subcategory}`);
      }
      revalidatePath(`/authors/${item.authorSlug}`);
    }
  } catch {
    // Safe no-op outside standard Next.js request context (e.g. unit tests / static export)
  }
}
