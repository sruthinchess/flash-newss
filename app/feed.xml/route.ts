import { AUTHORS } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { formatRssFeed, getSiteUrl, isTimelyNewsArticle } from '@/lib/discover';

export const revalidate = 1800;

export function GET() {
  const recent = getAllArticles()
    .filter(isTimelyNewsArticle)
    .slice(0, 150);
  const xml = formatRssFeed(recent, AUTHORS, getSiteUrl());
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=1800, stale-while-revalidate=3600',
    },
  });
}
