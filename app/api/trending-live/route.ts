import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveGoogleTrends } from '@/lib/trending-sources';
import { getArticleStore } from '@/lib/article-store';
import { ALL_CATEGORIES } from '@/lib/alerts';
import type { CategorySlug } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const categoryParam = req.nextUrl.searchParams.get('category');
  const preferredCategory =
    categoryParam && ALL_CATEGORIES.includes(categoryParam as CategorySlug)
      ? (categoryParam as CategorySlug)
      : undefined;

  try {
    const trends = await fetchLiveGoogleTrends({
      regions: ['IN', 'US'],
      preferredCategory,
    });
    const status = getArticleStore().getPublishStatus();

    return NextResponse.json(
      {
        ok: true,
        source: 'Google Trends Real-Time RSS (IN & US)',
        fetchedAt: new Date().toISOString(),
        schedule: 'Every hour (0 * * * *)',
        count: trends.length,
        trends: trends.slice(0, 12).map((t) => ({
          topic: t.topic,
          region: t.region,
          approxTraffic: t.approxTraffic,
          trafficLabel: t.trafficLabel,
          category: t.category,
          pubDate: t.pubDate,
          pictureSource: t.pictureSource,
          googlePictureUrl: t.googlePictureUrl,
          headline: t.newsItems[0]?.title ?? t.topic,
          newsSource: t.newsItems[0]?.source ?? 'Google News',
          newsCount: t.newsItems.length,
        })),
        publishStatus: status,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to fetch live Google Trends',
        trends: [],
      },
      { status: 500 }
    );
  }
}
