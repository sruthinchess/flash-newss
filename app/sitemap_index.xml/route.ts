import { getAllArticles } from '@/lib/article-store';
import {
  formatArticleSitemapShards,
  formatNewsSitemapShards,
  formatSitemapIndex,
  getSiteUrl,
} from '@/lib/discover';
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
  const sorted = [...approved].sort(
    (a, b) => Date.parse(b.dateModified) - Date.parse(a.dateModified)
  );
  const latestMod = sorted[0]?.dateModified ?? new Date().toISOString();
  const articleShards = formatArticleSitemapShards(approved, siteUrl);
  const newsShards = formatNewsSitemapShards(approved, siteUrl, Date.now());
  const xml = formatSitemapIndex(
    siteUrl,
    latestMod,
    articleShards.length,
    newsShards.length
  );
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=60, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
