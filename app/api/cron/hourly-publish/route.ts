import { NextRequest, NextResponse } from 'next/server';
import {
  HOURLY_INTERVAL_MS,
  MAX_ARTICLES_PER_HOUR,
  getArticleStore,
} from '@/lib/article-store';
import {
  autoIndexAllArticles,
  ensureHourlyAutoPublisher,
  generateAndPublishHourlyBatch,
} from '@/lib/hourly-publisher';
import { ALL_CATEGORIES } from '@/lib/alerts';
import { isRequestCronOrAdminAuthorized, sanitizePlainText } from '@/lib/admin-auth';
import { revalidateAllSitemapsAndHubs } from '@/lib/sitemap-revalidation';
import type { CategorySlug } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const VALID_CATEGORIES: CategorySlug[] = ALL_CATEGORIES;

export async function GET(req: NextRequest) {
  ensureHourlyAutoPublisher();
  const statusOnly = req.nextUrl.searchParams.get('status') === '1';
  const force = req.nextUrl.searchParams.get('force') === '1';
  const requestedCount = Number.parseInt(
    req.nextUrl.searchParams.get('count') ?? String(MAX_ARTICLES_PER_HOUR),
    10
  );
  const batchCount = Number.isFinite(requestedCount)
    ? Math.min(MAX_ARTICLES_PER_HOUR, Math.max(1, requestedCount))
    : MAX_ARTICLES_PER_HOUR;

  const store = getArticleStore();
  const currentStatus = store.getPublishStatus();

  if (statusOnly) {
    return NextResponse.json({
      ok: true,
      configured: Boolean(process.env.NVIDIA_API_KEY),
      editorialApprovalRequired: true,
      schedule:
        'Unverified AI auto-publishing is disabled. Articles are verified and published by the editorial desk.',
      autoIndexing: 'Enabled across XML/48h News/Image sitemaps, WebSub, and IndexNow',
      ...currentStatus,
    });
  }

  // Fail-closed CRON_SECRET / Admin session guard for operational triggers
  if (!isRequestCronOrAdminAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized cron or admin request' }, { status: 401 });
  }

  const lastMs = currentStatus.lastPublishedAt
    ? Date.parse(currentStatus.lastPublishedAt)
    : 0;
  const elapsed = Date.now() - lastMs;

  if (!force && lastMs > 0 && elapsed < HOURLY_INTERVAL_MS - 120_000) {
    const indexingReport = await autoIndexAllArticles();
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: 'Hourly batch already published within the current hour window; all articles verified and indexed',
      autoIndexed: true,
      indexingReport,
      ...store.getPublishStatus(),
    });
  }

  try {
    const batch = await generateAndPublishHourlyBatch(batchCount);
    revalidateAllSitemapsAndHubs(batch.articles);

    return NextResponse.json({
      ok: true,
      queuedForEditorialReview: true,
      editorialApprovalRequired: true,
      queuedCount: batch.records.length,
      maxArticlesPerHour: MAX_ARTICLES_PER_HOUR,
      queuedDrafts: batch.records,
      autoIndexed: true,
      indexingReport: batch.indexingReport,
      message:
        'AI-assisted trend drafts prepared for manual editorial verification. Unverified drafts are never auto-published.',
      status: store.getPublishStatus(),
    });
  } catch (err) {
    const indexingReport = await autoIndexAllArticles();
    return NextResponse.json(
      {
        ok: false,
        autoIndexed: true,
        indexingReport,
        error: err instanceof Error ? err.message : 'Hourly publish failed',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isRequestCronOrAdminAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized editorial generation request' }, { status: 401 });
  }
  ensureHourlyAutoPublisher();
  let preferredCategory: CategorySlug | undefined;
  let specificTopic: string | undefined;
  let batchCount = MAX_ARTICLES_PER_HOUR;

  try {
    const body = (await req.json().catch(() => ({}))) as {
      category?: string;
      topic?: string;
      count?: number;
    };
    if (
      body.category &&
      VALID_CATEGORIES.includes(body.category as CategorySlug)
    ) {
      preferredCategory = body.category as CategorySlug;
    }
    if (typeof body.topic === 'string' && body.topic.trim().length >= 2) {
      specificTopic = sanitizePlainText(body.topic, 120);
      batchCount = 1;
    }
    if (typeof body.count === 'number' && Number.isFinite(body.count)) {
      batchCount = Math.min(MAX_ARTICLES_PER_HOUR, Math.max(1, Math.floor(body.count)));
    }
  } catch {
    // Optional body
  }

  try {
    const batch = await generateAndPublishHourlyBatch(batchCount, {
      preferredCategory,
      specificTopic,
    });
    revalidateAllSitemapsAndHubs(batch.articles);
    const primaryArticle = batch.articles[0];
    const primaryRecord = batch.records[0];

    return NextResponse.json(
      {
        ok: true,
        queuedForEditorialReview: true,
        editorialApprovalRequired: true,
        queuedCount: batch.records.length,
        maxArticlesPerHour: MAX_ARTICLES_PER_HOUR,
        queuedDraft: primaryRecord,
        queuedBatch: batch.records,
        imageUrl: primaryArticle?.image.url ?? null,
        imageCredit: primaryArticle?.image.credit ?? null,
        imageSource: primaryRecord?.imageSource ?? null,
        trendingQuery: primaryRecord?.trendingQuery ?? null,
        autoIndexed: true,
        indexingReport: batch.indexingReport,
        message:
          'Draft prepared for manual editorial fact-checking. Unverified AI drafts are never auto-published.',
        status: getArticleStore().getPublishStatus(),
      },
      { status: 201 }
    );
  } catch (err) {
    const indexingReport = await autoIndexAllArticles();
    return NextResponse.json(
      {
        ok: false,
        autoIndexed: true,
        indexingReport,
        error: err instanceof Error ? err.message : 'Live report generation failed',
      },
      { status: 500 }
    );
  }
}
