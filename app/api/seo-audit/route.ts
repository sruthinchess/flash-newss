import { NextResponse } from 'next/server';
import { AUTHORS, CATEGORIES } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { runFullSiteSeoAudit } from '@/lib/editorial-intel';
import { buildGscMonitoringInsights } from '@/lib/seo-engine';

export const revalidate = 3600;

export function GET() {
  const articles = getAllArticles();
  const audit = runFullSiteSeoAudit(articles, AUTHORS, CATEGORIES);
  const gscInsights = buildGscMonitoringInsights(articles, AUTHORS, CATEGORIES);

  return NextResponse.json(
    {
      ok: true,
      audit,
      gscInsights,
    },
    {
      headers: {
        'Cache-Control':
          'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
      },
    }
  );
}
