import { getAllArticles } from '@/lib/article-store';
import { formatNewsSitemap, getSiteUrl } from '@/lib/discover';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 300;

export function GET() {
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved } = filterApprovedArticlesForIndexing(
    getAllArticles(),
    overrides
  );
  const siteUrl = getSiteUrl();
  const xml = formatNewsSitemap(approved, siteUrl, Date.now());
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=60, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
