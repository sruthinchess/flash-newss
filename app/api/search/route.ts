import { NextResponse } from 'next/server';
import { CATEGORIES } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { resolveArticleSubcategory } from '@/lib/taxonomy';
import type { SearchIndexItem } from '@/components/ReaderAccountModal';

export const revalidate = 60;

export function GET() {
  const categoryNameMap = new Map(CATEGORIES.map((c) => [c.slug, c.name]));

  const items: SearchIndexItem[] = getAllArticles().map((article) => ({
    slug: article.slug,
    title: article.title,
    category: article.category,
    categoryName: categoryNameMap.get(article.category) ?? article.category,
    subcategoryName: resolveArticleSubcategory(article).name,
    location: article.location,
    datePublished: article.datePublished,
    tags: article.tags,
  }));

  return NextResponse.json(items, {
    headers: {
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
