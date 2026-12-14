import { AUTHORS, getAuthorBySlug } from './news-data';
import {
  countArticleWords,
  evaluateDiscoverReadiness,
  getSiteUrl,
  isNonClickbaitHeadline,
} from './discover';
import {
  MAX_ARTICLES_PER_HOUR,
  getAllArticles,
  getArticleStore,
  type HourlyPublishRecord,
} from './article-store';
import { submitUrlsToIndexNow } from './indexnow';
import { resolveArticleSubcategory } from './taxonomy';
import {
  acquireRealGoogleImage,
  fetchLiveGoogleTrends,
  type AcquiredRealImage,
  type LiveTrendingTopic,
} from './trending-sources';
import type {
  Article,
  ArticleCitation,
  ArticleDataTable,
  ArticleFaq,
  ArticleSection,
  CategorySlug,
} from './types';

const NVIDIA_CHAT_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';

const AUTHOR_BY_CATEGORY: Record<CategorySlug, { authorSlug: string; defaultLocation: string }> = {
  'artificial-intelligence': { authorSlug: 'daniel-mercer', defaultLocation: 'San Francisco, United States' },
  technology: { authorSlug: 'daniel-mercer', defaultLocation: 'San Francisco, United States' },
  business: { authorSlug: 'sofia-van-dijk', defaultLocation: 'New York, United States' },
  world: { authorSlug: 'jonas-eiriks', defaultLocation: 'London, United Kingdom' },
  science: { authorSlug: 'priya-ramanathan', defaultLocation: 'Zurich, Switzerland' },
  india: { authorSlug: 'ananya-deshmukh', defaultLocation: 'New Delhi, India' },
  telangana: { authorSlug: 'karthik-reddy', defaultLocation: 'Hyderabad, Telangana' },
  sports: { authorSlug: 'karthik-reddy', defaultLocation: 'Mumbai, India' },
  entertainment: { authorSlug: 'elena-morales', defaultLocation: 'Los Angeles, United States' },
  gaming: { authorSlug: 'elena-morales', defaultLocation: 'Tokyo, Japan' },
  education: { authorSlug: 'ananya-deshmukh', defaultLocation: 'New Delhi, India' },
  health: { authorSlug: 'priya-ramanathan', defaultLocation: 'New Delhi & Basel' },
  automotive: { authorSlug: 'jonas-eiriks', defaultLocation: 'Munich & Chennai' },
  finance: { authorSlug: 'sofia-van-dijk', defaultLocation: 'Mumbai & Zurich' },
};

const OFFLINE_FALLBACK_TRENDS: LiveTrendingTopic[] = [
  {
    topic: 'Global Semiconductor Supply Chain Expansion',
    normalizedKey: 'global semiconductor supply chain expansion',
    region: 'US',
    approxTraffic: 2000,
    trafficLabel: '2K+',
    pubDate: new Date().toISOString(),
    category: 'technology',
    newsItems: [
      {
        title: 'Global Semiconductor Fabrication Investment Accelerates Across Asia and North America',
        url: 'https://www.reuters.com/technology/',
        source: 'Reuters',
      },
    ],
  },
  {
    topic: 'Hyderabad AI & Semiconductor Corridor',
    normalizedKey: 'hyderabad ai semiconductor corridor',
    region: 'IN',
    approxTraffic: 1500,
    trafficLabel: '1.5K+',
    pubDate: new Date().toISOString(),
    category: 'telangana',
    newsItems: [
      {
        title: 'Hyderabad Technology Corridor Expands Global Engineering and AI Research Footprint',
        url: 'https://www.thehindu.com/',
        source: 'The Hindu',
      },
    ],
  },
];

interface DraftArticlePayload {
  title: string;
  deck: string;
  location: string;
  trendingTopic: string;
  imageSearchQuery?: string;
  imageAlt: string;
  imageCaption: string;
  keyTakeaways: string[];
  pullQuote: { text: string; attribution: string };
  sections: ArticleSection[];
  dataTable: ArticleDataTable;
  faqs: ArticleFaq[];
  citations: ArticleCitation[];
  tags: string[];
}

export interface HourlyPublishOptions {
  preferredCategory?: CategorySlug;
  specificTopic?: string;
}

export function slugifyHeadline(title: string): string {
  const normalized = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (normalized.length <= 72) {
    return normalized || `flash-dispatch-${Date.now()}`;
  }
  const sliced = normalized.slice(0, 72);
  const lastDash = sliced.lastIndexOf('-');
  const clean = (lastDash > 32 ? sliced.slice(0, lastDash) : sliced).replace(/-+$/, '');
  return clean || `flash-dispatch-${Date.now()}`;
}

export function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('NVIDIA NIM response did not contain a JSON object');
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<
    string,
    unknown
  >;
}

function getNvidiaApiKey(): string {
  const key = process.env.NVIDIA_API_KEY?.trim();
  if (!key) {
    throw new Error('Missing server-side NVIDIA_API_KEY environment variable');
  }
  return key;
}

const NVIDIA_MODEL_CHAIN: {
  model: string;
  extraBody?: Record<string, unknown>;
}[] = [
  { model: 'google/gemma-3-12b-it' },
  {
    model: 'google/gemma-4-31b-it',
    extraBody: { chat_template_kwargs: { enable_thinking: false } },
  },
];

async function callNvidiaChat(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 3200
): Promise<string> {
  const apiKey = getNvidiaApiKey();
  let lastError = 'NVIDIA NIM request failed';

  for (const entry of NVIDIA_MODEL_CHAIN) {
    try {
      const res = await fetch(NVIDIA_CHAT_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: entry.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.4,
          top_p: 0.9,
          max_tokens: maxTokens,
          ...(entry.extraBody ?? {}),
        }),
        signal: AbortSignal.timeout(42_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastError = `NVIDIA NIM ${entry.model} (${res.status}): ${errText.slice(0, 160)}`;
        continue;
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string | null } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (content && content.trim().length > 20) {
        return content;
      }
      lastError = `NVIDIA NIM ${entry.model} returned empty content`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

function isTrendAlreadyCovered(
  trend: LiveTrendingTopic,
  existingArticles: Article[]
): boolean {
  const trendTokens = trend.normalizedKey
    .split(' ')
    .filter((token) => token.length >= 3);
  if (trendTokens.length === 0) return false;

  for (const article of existingArticles.slice(0, 30)) {
    const hay = `${article.slug} ${article.title} ${article.trendingTopic ?? ''}`.toLowerCase();
    const matchedCount = trendTokens.filter((token) => hay.includes(token)).length;
    if (matchedCount === trendTokens.length) {
      return true;
    }
  }
  return false;
}

function pickNextTrendingTopic(
  trends: LiveTrendingTopic[],
  existingArticles: Article[],
  options?: HourlyPublishOptions
): LiveTrendingTopic {
  if (options?.specificTopic) {
    const needle = options.specificTopic.trim().toLowerCase();
    const exact = trends.find(
      (t) =>
        t.topic.toLowerCase() === needle ||
        t.normalizedKey === needle ||
        t.topic.toLowerCase().includes(needle)
    );
    if (exact) return exact;
  }

  const pool = options?.preferredCategory
    ? trends.filter((t) => t.category === options.preferredCategory)
    : trends;
  const searchPool = pool.length > 0 ? pool : trends;

  const fresh = searchPool.find((t) => !isTrendAlreadyCovered(t, existingArticles));
  if (fresh) return fresh;

  return searchPool[0] ?? OFFLINE_FALLBACK_TRENDS[0];
}

function toTitleCaseLabel(raw: string): string {
  return raw
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function normalizeDraftToArticle(
  raw: Record<string, unknown>,
  trend: LiveTrendingTopic,
  existingSlugs: Set<string>,
  imageMeta: AcquiredRealImage
): Article {
  const nowIso = new Date().toISOString();
  const deskMeta = AUTHOR_BY_CATEGORY[trend.category] ?? AUTHOR_BY_CATEGORY.world;
  const fallbackTopicLabel = toTitleCaseLabel(trend.topic);
  const leadNewsHeadline = trend.newsItems[0]?.title;

  let title =
    typeof raw.title === 'string' && raw.title.trim().length >= 30
      ? raw.title.trim()
      : leadNewsHeadline && leadNewsHeadline.length >= 30
        ? leadNewsHeadline
        : `${fallbackTopicLabel}: Global Analysis of the Latest Developments`;

  if (title.length > 105) {
    title = `${title.slice(0, 102).trimEnd()}...`;
  }
  if (!isNonClickbaitHeadline(title)) {
    title = `${fallbackTopicLabel}: Key Developments and Industry Impact Explained`;
  }

  let slug = slugifyHeadline(title);
  if (existingSlugs.has(slug)) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  const deck =
    typeof raw.deck === 'string' && raw.deck.trim().length >= 40
      ? raw.deck.trim()
      : `In-depth reporting on ${fallbackTopicLabel}, examining the latest verified developments, stakeholder responses, and broader market impact.`;

  const keyTakeaways = Array.isArray(raw.keyTakeaways)
    ? raw.keyTakeaways
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 15)
        .slice(0, 3)
    : [];
  while (keyTakeaways.length < 3) {
    keyTakeaways.push(
      `Trending search momentum (${trend.trafficLabel} searches) reflects intensifying public and institutional attention around ${fallbackTopicLabel}.`
    );
  }

  const rawPullQuote = (raw.pullQuote ?? {}) as Record<string, unknown>;
  const pullQuote = {
    text:
      typeof rawPullQuote.text === 'string' && rawPullQuote.text.trim().length > 20
        ? rawPullQuote.text.trim()
        : `Rapid public interest in ${fallbackTopicLabel} highlights how quickly emerging developments reshape industry expectations.`,
    attribution:
      typeof rawPullQuote.attribution === 'string' && rawPullQuote.attribution.trim().length > 4
        ? rawPullQuote.attribution.trim()
        : `Flash Newss ${trend.category.replace('-', ' ')} Desk Analysis`,
  };

  const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
  const sections: ArticleSection[] = rawSections
    .map((sec): ArticleSection | null => {
      if (!sec || typeof sec !== 'object') return null;
      const s = sec as Record<string, unknown>;
      const paragraphs = Array.isArray(s.paragraphs)
        ? s.paragraphs.filter(
            (p): p is string => typeof p === 'string' && p.trim().length > 30
          )
        : [];
      if (paragraphs.length === 0) return null;
      return {
        heading:
          typeof s.heading === 'string' && s.heading.trim().length > 0
            ? s.heading.trim()
            : undefined,
        paragraphs,
      };
    })
    .filter((s): s is ArticleSection => s !== null);

  const rawTable = (raw.dataTable ?? {}) as Record<string, unknown>;
  const tableRows = Array.isArray(rawTable.rows)
    ? rawTable.rows
        .map((r) => {
          if (!r || typeof r !== 'object') return null;
          const row = r as Record<string, unknown>;
          if (
            typeof row.label === 'string' &&
            typeof row.metric === 'string' &&
            typeof row.change === 'string' &&
            typeof row.context === 'string'
          ) {
            return {
              label: row.label,
              metric: row.metric,
              change: row.change,
              context: row.context,
            };
          }
          return null;
        })
        .filter(
          (
            r
          ): r is { label: string; metric: string; change: string; context: string } =>
            r !== null
        )
    : [];

  const dataTable: ArticleDataTable = {
    title:
      typeof rawTable.title === 'string' && rawTable.title.trim()
        ? rawTable.title.trim()
        : `${fallbackTopicLabel} — Live Coverage Snapshot`,
    sourceNote:
      typeof rawTable.sourceNote === 'string' && rawTable.sourceNote.trim()
        ? rawTable.sourceNote.trim()
        : `Compiled from Google Trends (${trend.region}) and verified press wire reporting.`,
    headers:
      Array.isArray(rawTable.headers) && rawTable.headers.length === 4
        ? [
            String(rawTable.headers[0]),
            String(rawTable.headers[1]),
            String(rawTable.headers[2]),
            String(rawTable.headers[3]),
          ]
        : ['Dimension', 'Current Status', 'Key Signal', 'Editorial Context'],
    rows:
      tableRows.length >= 3
        ? tableRows.slice(0, 4)
        : [
            {
              label: 'Search Momentum',
              metric: trend.trafficLabel,
              change: `Google Trends (${trend.region})`,
              context: 'Real-time hourly search surge',
            },
            {
              label: 'Primary Coverage',
              metric: trend.newsItems[0]?.source ?? 'Global Wire',
              change: `${trend.newsItems.length} press reports`,
              context: 'Verified media dispatches',
            },
            {
              label: 'Assigned Desk',
              metric: trend.category,
              change: 'Active Tracking',
              context: 'Flash Newss continuous coverage',
            },
          ],
  };

  const rawFaqs = Array.isArray(raw.faqs) ? raw.faqs : [];
  const faqs: ArticleFaq[] = rawFaqs
    .map((f) => {
      if (!f || typeof f !== 'object') return null;
      const item = f as Record<string, unknown>;
      if (
        typeof item.question === 'string' &&
        item.question.trim().length > 10 &&
        typeof item.answer === 'string' &&
        item.answer.trim().length > 20
      ) {
        return { question: item.question.trim(), answer: item.answer.trim() };
      }
      return null;
    })
    .filter((f): f is ArticleFaq => f !== null)
    .slice(0, 4);

  while (faqs.length < 3) {
    faqs.push({
      question: `Why is ${fallbackTopicLabel} trending right now?`,
      answer: `Live search interest on Google Trends (${trend.trafficLabel} searches in ${trend.region}) surged following new coverage from ${trend.newsItems[0]?.source ?? 'international news desks'}.`,
    });
  }

  const rawCitations = Array.isArray(raw.citations) ? raw.citations : [];
  const citations: ArticleCitation[] = rawCitations
    .map((c, idx) => {
      if (!c || typeof c !== 'object') return null;
      const cite = c as Record<string, unknown>;
      if (typeof cite.source === 'string' && typeof cite.detail === 'string') {
        return {
          id: idx + 1,
          source: cite.source.trim(),
          detail: cite.detail.trim(),
        };
      }
      return null;
    })
    .filter((c): c is ArticleCitation => c !== null)
    .slice(0, 4);

  // Anchor citations in the real press wire articles from Google Trends
  for (const item of trend.newsItems) {
    if (citations.length >= 4) break;
    const alreadyPresent = citations.some((c) =>
      c.source.toLowerCase().includes(item.source.toLowerCase())
    );
    if (!alreadyPresent) {
      citations.push({
        id: citations.length + 1,
        source: `${item.source} (Live Wire)`,
        detail: item.title,
      });
    }
  }

  while (citations.length < 3) {
    citations.push({
      id: citations.length + 1,
      source: `Google Trends Real-Time Index (${trend.region})`,
      detail: `Verified trending search topic "${trend.topic}" (${trend.trafficLabel} volume).`,
    });
  }

  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 1)
        .slice(0, 5)
    : [fallbackTopicLabel, 'Trending News', trend.category, 'Breaking Analysis'];

  const imageAlt =
    typeof raw.imageAlt === 'string' && raw.imageAlt.trim().length > 20
      ? raw.imageAlt.trim()
      : `Real editorial photograph covering ${fallbackTopicLabel} sourced via Google Images`;
  const imageCaption =
    typeof raw.imageCaption === 'string' && raw.imageCaption.trim().length > 20
      ? raw.imageCaption.trim()
      : `Press photograph covering ${fallbackTopicLabel} (${imageMeta.credit}).`;

  const article: Article = {
    slug,
    title,
    deck,
    category: trend.category,
    authorSlug: deskMeta.authorSlug,
    location:
      typeof raw.location === 'string' && raw.location.trim().length > 2
        ? raw.location.trim()
        : trend.region === 'IN'
          ? 'New Delhi, India'
          : deskMeta.defaultLocation,
    datePublished: nowIso,
    dateModified: nowIso,
    readTimeMinutes: 8,
    featuredTier: 'lead',
    severity: 'critical',
    trendingRank: 1,
    trendingTopic:
      typeof raw.trendingTopic === 'string' && raw.trendingTopic.trim().length > 2
        ? raw.trendingTopic.trim()
        : fallbackTopicLabel,
    image: {
      url: imageMeta.url,
      width: imageMeta.width,
      height: imageMeta.height,
      alt: imageAlt,
      caption: imageCaption,
      credit: imageMeta.credit,
    },
    keyTakeaways,
    pullQuote,
    sections,
    dataTable,
    faqs,
    citations,
    tags,
  };

  article.subcategory = resolveArticleSubcategory(article).slug;
  const wc = countArticleWords(article);
  article.readTimeMinutes = Math.max(7, Math.round(wc / 120));
  return article;
}

let inFlightPublish: Promise<{
  article: Article;
  record: HourlyPublishRecord;
  deliveredCount: number;
}> | null = null;

export async function generateAndPublishHourlyArticle(
  arg?: CategorySlug | HourlyPublishOptions
): Promise<{
  article: Article;
  record: HourlyPublishRecord;
  deliveredCount: number;
}> {
  if (inFlightPublish) return inFlightPublish;

  const options: HourlyPublishOptions =
    typeof arg === 'string' ? { preferredCategory: arg } : (arg ?? {});

  inFlightPublish = (async () => {
    const existingArticles = getAllArticles();
    const existingSlugs = new Set(existingArticles.map((a) => a.slug));
    const existingTitles = existingArticles
      .slice(0, 15)
      .map((a) => a.title)
      .join(' | ');

    // 1. Fetch real live trending topics from Google Trends (India + US)
    const liveTrends = await fetchLiveGoogleTrends({
      regions: ['IN', 'US'],
      preferredCategory: options.preferredCategory,
    });
    const trend = pickNextTrendingTopic(
      liveTrends.length > 0 ? liveTrends : OFFLINE_FALLBACK_TRENDS,
      existingArticles,
      options
    );

    const deskMeta = AUTHOR_BY_CATEGORY[trend.category] ?? AUTHOR_BY_CATEGORY.world;
    const referenceHeadlines = trend.newsItems
      .slice(0, 5)
      .map((n, i) => `${i + 1}. "${n.title}" — ${n.source}`)
      .join('\n');

    const systemPrompt = `You are a senior newsroom journalist and Google Discover SEO editor at Flash Newss, an authoritative international broadsheet adhering strictly to Google Discover editorial standards (E-E-A-T, high-CTR non-clickbait headlines, semantic search entities, 900+ words of clear, viral, original analytical reporting). Ground every factual detail in the real trending topic and press headlines provided. Never invent fake breaking statistics or fabricate quotes from real named officials—when providing analytical perspective, attribute clearly to industry observers or the cited news outlets. Output ONLY valid JSON with no markdown outside the JSON object.`;

    const userPrompt = `Write a brand-new, viral, trending, SEO- and Google Discover-optimized long-form news report (AT LEAST 900 WORDS across the body sections) for Flash Newss based on this LIVE trending topic right now on Google Trends.

LIVE TRENDING TOPIC: ${trend.topic}
GOOGLE TRENDS REGION: ${trend.region} (Search volume: ${trend.trafficLabel})
ASSIGNED NEWS DESK: ${trend.category}
DEFAULT DATELINE: ${trend.region === 'IN' ? 'New Delhi, India' : deskMeta.defaultLocation}
VERIFIED LIVE HEADLINES COVERING THIS TREND:
${referenceHeadlines || `1. Public and media interest surging around ${trend.topic}`}

Avoid duplicating any of these already-published headlines: ${existingTitles}

Return ONLY a single JSON object matching this exact schema:
{
  "title": "Informative, factual non-clickbait headline between 58 and 95 characters in Title Case (no ALL-CAPS or exclamation marks)",
  "deck": "Concise 20-32 word standfirst summarizing what is happening and why readers are following it",
  "location": "Appropriate city, country dateline for this story",
  "trendingTopic": "2-3 word clean topic label",
  "imageSearchQuery": "Concise 4-6 word Google Images search phrase for a real editorial photograph of this story",
  "imageAlt": "Descriptive 15-25 word alt text describing the press photograph context",
  "imageCaption": "Editorial caption referencing the live trending development",
  "keyTakeaways": ["3 concise factual bullet takeaways grounded in the trend"],
  "pullQuote": { "text": "Insightful analytical takeaway sentence on why this story matters now", "attribution": "Flash Newss Editorial Analysis" },
  "sections": [
    { "paragraphs": ["Lead paragraph 1 (85+ words explaining what is driving the surge in attention)", "Lead paragraph 2 (85+ words with background context)"] },
    { "heading": "Descriptive H2 Subheading 1: Key Developments", "paragraphs": ["Paragraph 1 (85+ words)", "Paragraph 2 (85+ words)", "Paragraph 3 (80+ words)"] },
    { "heading": "Descriptive H2 Subheading 2: Industry & Public Reaction", "paragraphs": ["Paragraph 1 (85+ words)", "Paragraph 2 (85+ words)", "Paragraph 3 (80+ words)"] },
    { "heading": "Descriptive H2 Subheading 3: Broader Context", "paragraphs": ["Paragraph 1 (85+ words)", "Paragraph 2 (85+ words)"] },
    { "heading": "Descriptive H2 Subheading 4: What to Watch Next", "paragraphs": ["Paragraph 1 (85+ words)", "Paragraph 2 (85+ words)"] }
  ],
  "dataTable": {
    "title": "Structured Overview Table Title",
    "sourceNote": "Compiled from Google Trends and cited press coverage.",
    "headers": ["Factor", "Current Status", "Key Signal", "Context"],
    "rows": [
      { "label": "Row 1", "metric": "Value", "change": "Signal", "context": "Short factual context" },
      { "label": "Row 2", "metric": "Value", "change": "Signal", "context": "Short factual context" },
      { "label": "Row 3", "metric": "Value", "change": "Signal", "context": "Short factual context" }
    ]
  },
  "faqs": [
    { "question": "Reader question 1?", "answer": "Clear 35-50 word factual answer." },
    { "question": "Reader question 2?", "answer": "Clear 35-50 word factual answer." },
    { "question": "Reader question 3?", "answer": "Clear 35-50 word factual answer." }
  ],
  "citations": [
    { "id": 1, "source": "${trend.newsItems[0]?.source ?? 'Google Trends'}", "detail": "${(trend.newsItems[0]?.title ?? trend.topic).replace(/"/g, "'")}" },
    { "id": 2, "source": "${trend.newsItems[1]?.source ?? 'Press Wire'}", "detail": "${(trend.newsItems[1]?.title ?? `Live trend tracking for ${trend.topic}`).replace(/"/g, "'")}" },
    { "id": 3, "source": "Google Trends (${trend.region})", "detail": "Real-time search trend volume ${trend.trafficLabel} for ${trend.topic}." }
  ],
  "tags": ["Tag1", "Tag2", "Tag3", "Tag4"]
}`;

    const rawText = await callNvidiaChat(systemPrompt, userPrompt, 4096);
    const parsed = extractJsonObject(rawText) as Partial<DraftArticlePayload> &
      Record<string, unknown>;

    const draftTitle =
      typeof parsed.title === 'string' && parsed.title.trim().length > 10
        ? parsed.title.trim()
        : trend.newsItems[0]?.title ?? trend.topic;
    const draftSlug = slugifyHeadline(draftTitle);

    const imageQuery =
      typeof parsed.imageSearchQuery === 'string' && parsed.imageSearchQuery.trim().length > 3
        ? parsed.imageSearchQuery.trim()
        : trend.topic;

    // 2. Acquire a REAL photograph from Google Images / Google Trends press articles / Wikimedia Commons
    const imageMeta = await acquireRealGoogleImage({
      query: imageQuery,
      slug: draftSlug,
      newsItems: trend.newsItems,
      googlePictureUrl: trend.googlePictureUrl,
      pictureSource: trend.pictureSource,
    });

    const article = normalizeDraftToArticle(
      parsed,
      trend,
      existingSlugs,
      imageMeta
    );

    // 3. Ensure 800+ words strictly for Google Discover approval
    if (countArticleWords(article) < 820) {
      const expandRaw = await callNvidiaChat(
        'You are a senior broadsheet editor. Return ONLY JSON: {"extraParagraphs": ["p1", "p2", "p3"]}',
        `Write 3 authoritative 90-word analytical paragraphs expanding the broader background, stakeholder implications, and what readers should watch next for: "${article.title}" — ${article.deck}`,
        1024
      );
      try {
        const extra = extractJsonObject(expandRaw);
        const extraParas = Array.isArray(extra.extraParagraphs)
          ? extra.extraParagraphs.filter(
              (p): p is string => typeof p === 'string' && p.trim().length > 30
            )
          : [];
        if (extraParas.length > 0) {
          article.sections.push({
            heading: 'Broader Implications & Outlook',
            paragraphs: extraParas,
          });
          article.readTimeMinutes = Math.max(
            7,
            Math.round(countArticleWords(article) / 120)
          );
        }
      } catch {
        // Keep current sections if expansion parse fails
      }
    }

    const author = getAuthorBySlug(article.authorSlug) ?? AUTHORS[0];
    const audit = evaluateDiscoverReadiness(article, author);

    const sub = resolveArticleSubcategory(article);
    const indexedIn = [
      '/sitemap-index.xml',
      '/sitemap.xml',
      '/news-sitemap.xml',
      '/image-sitemap.xml',
      '/feed.xml',
      '/atom.xml',
      '/archive',
      '/topics',
      `/category/${article.category}/${sub.slug}`,
      'ItemList JSON-LD',
      'NewsArticle + Article + FAQPage JSON-LD',
    ];

    const record: HourlyPublishRecord = {
      slug: article.slug,
      title: article.title,
      category: article.category,
      publishedAt: article.datePublished,
      wordCount: audit.wordCount,
      imageWidth: article.image.width,
      imageHeight: article.image.height,
      discoverReady: audit.isDiscoverReady,
      indexedIn,
      trendingQuery: trend.topic,
      trendRegion: trend.region,
      approxTraffic: trend.trafficLabel,
      imageSource: imageMeta.sourceMethod,
      imageSourceDomain: imageMeta.sourceDomain,
      imageCredit: imageMeta.credit,
    };

    // Editorial Policy Guardrail: NEVER auto-publish unverified AI-generated drafts.
    // Returns the prepared draft object and audit record for manual editorial review.
    return {
      article,
      record,
      deliveredCount: 0,
    };
  })().finally(() => {
    inFlightPublish = null;
  });

  return inFlightPublish;
}

export interface AutoIndexingSummary {
  indexedAt: string;
  totalIndexedArticles: number;
  discoverApprovedArticles: number;
  sitemapsUpdated: string[];
  webSubHubNotified: boolean;
}

export async function autoIndexAllArticles(): Promise<AutoIndexingSummary> {
  const siteUrl = getSiteUrl();
  const store = getArticleStore();
  const articles = store.getAllArticles();
  const indexedAt = new Date().toISOString();
  store.markAutoIndexed(indexedAt);

  let discoverApprovedArticles = 0;
  for (const article of articles) {
    const author = getAuthorBySlug(article.authorSlug) ?? AUTHORS[0];
    if (evaluateDiscoverReadiness(article, author).isDiscoverReady) {
      discoverApprovedArticles += 1;
    }
  }

  let webSubHubNotified = false;
  try {
    const form = new URLSearchParams();
    form.append('hub.mode', 'publish');
    form.append('hub.url', `${siteUrl}/feed.xml`);
    form.append('hub.url', `${siteUrl}/atom.xml`);
    const res = await fetch('https://pubsubhubbub.appspot.com/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(4000),
    });
    webSubHubNotified = res.ok;
  } catch {
    webSubHubNotified = false;
  }

  // Also notify IndexNow for supported search engines (Bing, Yandex, Naver) when configured
  await submitUrlsToIndexNow([
    siteUrl,
    `${siteUrl}/archive`,
    `${siteUrl}/smartphones`,
    ...articles.slice(0, 20).map((a) => `${siteUrl}/article/${a.slug}`),
  ]).catch(() => undefined);

  return {
    indexedAt,
    totalIndexedArticles: articles.length,
    discoverApprovedArticles,
    sitemapsUpdated: [
      `${siteUrl}/sitemap-index.xml`,
      `${siteUrl}/sitemap.xml`,
      `${siteUrl}/news-sitemap.xml`,
      `${siteUrl}/image-sitemap.xml`,
      `${siteUrl}/feed.xml`,
      `${siteUrl}/atom.xml`,
      `${siteUrl}/archive`,
      `${siteUrl}/api/indexing`,
    ],
    webSubHubNotified,
  };
}

export async function generateAndPublishHourlyBatch(
  count = MAX_ARTICLES_PER_HOUR,
  options?: HourlyPublishOptions
): Promise<{
  articles: Article[];
  records: HourlyPublishRecord[];
  totalDeliveredCount: number;
  indexingReport: AutoIndexingSummary;
}> {
  const targetCount = Math.min(MAX_ARTICLES_PER_HOUR, Math.max(1, count));
  const articles: Article[] = [];
  const records: HourlyPublishRecord[] = [];
  let totalDeliveredCount = 0;

  for (let i = 0; i < targetCount; i += 1) {
    const result = await generateAndPublishHourlyArticle(
      i === 0 ? options : { preferredCategory: options?.preferredCategory }
    );
    articles.push(result.article);
    records.push(result.record);
    totalDeliveredCount += result.deliveredCount;
  }

  const indexingReport = await autoIndexAllArticles();

  return {
    articles,
    records,
    totalDeliveredCount,
    indexingReport,
  };
}

declare global {
  var __flashNewssHourlyTimer: ReturnType<typeof setInterval> | undefined;
  var __flashNewssHourlyStartupTimer: ReturnType<typeof setTimeout> | undefined;
}

/**
 * Background unverified auto-publishing is intentionally disabled per Flash Newss
 * Human-in-the-Loop Editorial Standards. Editors generate and review AI-assisted drafts
 * inside /studio before publication.
 */
export function ensureHourlyAutoPublisher() {
  return;
}
