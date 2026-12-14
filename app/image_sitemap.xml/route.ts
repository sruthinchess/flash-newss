import { getAllArticles } from '@/lib/article-store';
import { formatImageSitemap, getSiteUrl } from '@/lib/discover';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 3600;

export function GET() {
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved } = filterApprovedArticlesForIndexing(
    getAllArticles(),
    overrides
  );
  const xml = formatImageSitemap(approved, getSiteUrl());
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900, s-maxage=3600, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
