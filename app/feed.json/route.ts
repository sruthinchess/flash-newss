import { AUTHORS } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { formatJsonFeed, getSiteUrl, isTimelyNewsArticle } from '@/lib/discover';

export const revalidate = 1800;

export function GET() {
  const recent = getAllArticles()
    .filter(isTimelyNewsArticle)
    .slice(0, 150);
  const payload = formatJsonFeed(recent, AUTHORS, getSiteUrl());
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/feed+json; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=1800, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
