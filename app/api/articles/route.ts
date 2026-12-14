import { NextRequest, NextResponse } from 'next/server';
import { AUTHORS, CATEGORIES, getAuthorBySlug } from '@/lib/news-data';
import {
  getAllArticles,
  getArticleStore,
  type HourlyPublishRecord,
} from '@/lib/article-store';
import { isRequestAdminAuthorized, sanitizePlainText } from '@/lib/admin-auth';
import {
  countArticleWords,
  evaluateDiscoverReadiness,
  toArticleCardSummary,
} from '@/lib/discover';
import { autoIndexAllArticles, slugifyHeadline } from '@/lib/hourly-publisher';
import { evaluateArticleQualityGate } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';
import { revalidateAllSitemapsAndHubs } from '@/lib/sitemap-revalidation';
import type { Article, CategorySlug } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(req: NextRequest) {
  const categoryFilter = req.nextUrl.searchParams.get('category')?.trim();
  const baseArticles = getAllArticles();
  const allArticles =
    categoryFilter && categoryFilter !== 'all'
      ? baseArticles.filter((a) => a.category === categoryFilter)
      : baseArticles;
  const mode = req.nextUrl.searchParams.get('mode') ?? 'summaries';
  const fetchAll = req.nextUrl.searchParams.get('all') === '1';
  const offsetParam = Number.parseInt(
    req.nextUrl.searchParams.get('offset') ?? '0',
    10
  );
  const limitParam = Number.parseInt(
    req.nextUrl.searchParams.get('limit') ?? '48',
    10
  );

  const offset = Number.isFinite(offsetParam) ? Math.max(0, offsetParam) : 0;
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(500, limitParam))
    : 48;

  const slice = fetchAll
    ? allArticles
    : allArticles.slice(offset, offset + limit);

  const items =
    mode === 'full' ? slice : slice.map((article) => toArticleCardSummary(article));

  return NextResponse.json(
    {
      ok: true,
      storageCapacity: 'unlimited',
      total: allArticles.length,
      offset: fetchAll ? 0 : offset,
      count: items.length,
      items,
    },
    {
      headers: {
        'Cache-Control':
          'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Administrator authentication is required to submit or publish articles.',
      },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Partial<Article> & {
      humanReviewed?: boolean;
      submittedBy?: string;
    };
    if (
      !body.title ||
      !body.deck ||
      !body.category ||
      !body.authorSlug ||
      !body.image?.url ||
      !Array.isArray(body.sections) ||
      body.sections.length === 0
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Missing required fields: title, deck, category, authorSlug, image.url, sections',
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const cleanTitle = sanitizePlainText(body.title, 180);
    const cleanDeck = sanitizePlainText(body.deck, 340);
    const slug = body.slug?.trim() || slugifyHeadline(cleanTitle);

    const article: Article = {
      slug,
      title: cleanTitle,
      deck: cleanDeck,
      category: body.category as CategorySlug,
      subcategory: body.subcategory,
      authorSlug: body.authorSlug,
      location: sanitizePlainText(body.location || 'Global Desk', 80),
      datePublished: body.datePublished || nowIso,
      dateModified: body.dateModified || nowIso,
      readTimeMinutes: body.readTimeMinutes ?? 7,
      featuredTier: body.featuredTier ?? 'dispatch',
      severity: body.severity ?? 'standard',
      trendingRank: body.trendingRank,
      trendingTopic: body.trendingTopic,
      image: {
        url: body.image.url.trim(),
        width: body.image.width ?? 1376,
        height: body.image.height ?? 768,
        alt: sanitizePlainText(body.image.alt || cleanTitle, 260),
        caption: sanitizePlainText(body.image.caption || cleanDeck, 280),
        credit: sanitizePlainText(body.image.credit || 'Flash Newss Desk', 120),
      },
      keyTakeaways: Array.isArray(body.keyTakeaways)
        ? body.keyTakeaways.map((k) => sanitizePlainText(String(k), 280))
        : [cleanDeck],
      pullQuote: body.pullQuote ?? {
        text: cleanDeck,
        attribution: sanitizePlainText(body.location || 'Flash Newss Editorial Desk', 100),
      },
      sections: body.sections,
      dataTable: body.dataTable,
      faqs: Array.isArray(body.faqs) ? body.faqs : [],
      citations: Array.isArray(body.citations) ? body.citations : [],
      tags: Array.isArray(body.tags) && body.tags.length >= 3
        ? body.tags.map((t) => sanitizePlainText(String(t), 60))
        : [body.category, 'Trending News', 'Global Report'],
    };

    const existingArticles = getAllArticles();
    const qualityReport = evaluateArticleQualityGate(article, {
      existingArticles,
      authors: AUTHORS,
      categories: CATEGORIES,
    });

    if (qualityReport.automatedDecision === 'rejected') {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          decision: 'rejected',
          error: 'Draft blocked by Automated Quality Gate due to policy or safety violations.',
          qualityReport,
        },
        { status: 422 }
      );
    }

    if (qualityReport.automatedDecision === 'needs-human-review' && !body.humanReviewed) {
      const queued = getQualityReviewStore().queueDraftForHumanReview({
        article,
        submittedAt: nowIso,
        submittedBy: sanitizePlainText(body.submittedBy || 'Editorial API', 80),
        automatedDecision: qualityReport.automatedDecision,
        flagReasons: qualityReport.flagReasons,
        reviewStatus: 'needs-human-review',
      });

      return NextResponse.json(
        {
          ok: true,
          published: false,
          queuedForHumanReview: true,
          decision: 'needs-human-review',
          message:
            'Draft flagged by Quality Gate and held in the Human Editorial Review queue before publication.',
          queuedItem: queued.article.slug,
          qualityReport,
        },
        { status: 202 }
      );
    }

    const author = getAuthorBySlug(article.authorSlug);
    const audit = evaluateDiscoverReadiness(article, author);
    const wordCount = countArticleWords(article);

    const record: HourlyPublishRecord = {
      slug: article.slug,
      title: article.title,
      category: article.category,
      publishedAt: article.datePublished,
      wordCount,
      imageWidth: article.image.width,
      imageHeight: article.image.height,
      discoverReady: audit.isDiscoverReady,
      indexedIn: [
        `/article/${article.slug}`,
        '/archive',
        '/sitemap.xml',
        '/news-sitemap.xml',
        '/image-sitemap.xml',
        '/feed.xml',
        '/atom.xml',
        '/feed.json',
      ],
    };

    const stored = getArticleStore().addGeneratedArticle(article, record);
    revalidateAllSitemapsAndHubs([stored]);
    const indexingReport = await autoIndexAllArticles();

    return NextResponse.json(
      {
        ok: true,
        published: true,
        storageCapacity: 'unlimited',
        article: stored,
        discoverScore: `${audit.passedCount}/${audit.totalCount}`,
        isDiscoverReady: audit.isDiscoverReady,
        qualityReport,
        indexingReport,
        status: getArticleStore().getPublishStatus(),
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to store article',
      },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: 'Administrator authentication required to modify articles.' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as Partial<Article> & { slug?: string };
    const slug = body.slug?.trim();
    if (!slug) {
      return NextResponse.json(
        { ok: false, error: 'Missing required article slug.' },
        { status: 400 }
      );
    }

    const updated = getArticleStore().updateArticle(slug, {
      ...(body.title ? { title: sanitizePlainText(body.title, 180) } : {}),
      ...(body.deck ? { deck: sanitizePlainText(body.deck, 340) } : {}),
      ...(body.location ? { location: sanitizePlainText(body.location, 80) } : {}),
      ...(body.category ? { category: body.category as CategorySlug } : {}),
      ...(body.subcategory ? { subcategory: body.subcategory } : {}),
      ...(Array.isArray(body.sections) ? { sections: body.sections } : {}),
      ...(Array.isArray(body.tags)
        ? { tags: body.tags.map((t) => sanitizePlainText(String(t), 60)) }
        : {}),
      ...(body.image ? { image: body.image } : {}),
      dateModified: new Date().toISOString(),
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: `Article '${slug}' not found.` },
        { status: 404 }
      );
    }

    revalidateAllSitemapsAndHubs([updated]);
    const indexingReport = await autoIndexAllArticles();

    return NextResponse.json({
      ok: true,
      updated: true,
      article: updated,
      indexingReport,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update article',
      },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json(
      { ok: false, error: 'Administrator authentication required to delete articles.' },
      { status: 401 }
    );
  }

  const slugFromQuery = req.nextUrl.searchParams.get('slug')?.trim();
  const body = (await req.json().catch(() => ({}))) as { slug?: string };
  const slug = slugFromQuery || body.slug?.trim();

  if (!slug) {
    return NextResponse.json(
      { ok: false, error: 'Missing required article slug to delete.' },
      { status: 400 }
    );
  }

  const existing = getAllArticles().find((a) => a.slug === slug);
  const removed = getArticleStore().deleteArticle(slug);
  if (!removed) {
    return NextResponse.json(
      { ok: false, error: `Article '${slug}' not found.` },
      { status: 404 }
    );
  }

  revalidateAllSitemapsAndHubs(existing ? [existing] : []);
  const indexingReport = await autoIndexAllArticles();

  return NextResponse.json({
    ok: true,
    deleted: true,
    slug,
    indexingReport,
  });
}
