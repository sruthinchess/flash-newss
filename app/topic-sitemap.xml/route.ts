import { AUTHORS } from '@/lib/news-data';
import { getAllArticles, getAllLiveTags } from '@/lib/article-store';
import { formatTopicSitemap, getSiteUrl } from '@/lib/discover';
import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 300;

export function GET() {
  const overrides = getQualityReviewStore().getAllOverrides();
  const { approved } = filterApprovedArticlesForIndexing(
    getAllArticles(),
    overrides
  );
  const tags = getAllLiveTags();
  const xml = formatTopicSitemap(approved, AUTHORS, tags, getSiteUrl());
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=60, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
