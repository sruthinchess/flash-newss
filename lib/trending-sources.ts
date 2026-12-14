import fs from 'node:fs';
import path from 'node:path';
import { isSafePublicHttpUrl } from './admin-auth';
import type { CategorySlug } from './types';

export interface TrendingNewsItem {
  title: string;
  url: string;
  source: string;
  pictureUrl?: string;
}

export interface LiveTrendingTopic {
  topic: string;
  normalizedKey: string;
  region: 'US' | 'IN';
  approxTraffic: number;
  trafficLabel: string;
  pubDate: string;
  category: CategorySlug;
  googlePictureUrl?: string;
  pictureSource?: string;
  newsItems: TrendingNewsItem[];
}

export interface AcquiredRealImage {
  url: string;
  width: number;
  height: number;
  credit: string;
  sourceDomain: string;
  sourceMethod:
    | 'google-custom-search'
    | 'google-trends-press-photo'
    | 'wikimedia-commons'
    | 'google-images-cache';
  originalUrl: string;
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseTrafficCount(raw: string): number {
  const cleaned = raw.replace(/[,+\s]/g, '').toUpperCase();
  const match = cleaned.match(/^(\d+(?:\.\d+)?)([KM])?$/);
  if (!match) return 0;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num)) return 0;
  if (match[2] === 'M') return Math.round(num * 1_000_000);
  if (match[2] === 'K') return Math.round(num * 1_000);
  return Math.round(num);
}

export function isEditorialWorthyTrend(trend: {
  topic: string;
  newsItems: TrendingNewsItem[];
}): boolean {
  const combined = [
    trend.topic,
    ...trend.newsItems.map((n) => `${n.title} ${n.url}`),
  ]
    .join(' ')
    .toLowerCase();

  const excludedPatterns = [
    /\bobituar(y|ies)\b/,
    /\bwordle\b/,
    /\bconnections\s+(hint|answer)\b/,
    /\bstrands\s+hint\b/,
    /\blottery\s+results?\b/,
    /\bpowerball\s+numbers?\b/,
    /\bhoroscope\b/,
    /\bcoupon\s+code\b/,
    /\bpromo\s+code\b/,
  ];

  if (excludedPatterns.some((rx) => rx.test(combined))) {
    return false;
  }

  return trend.topic.trim().length >= 3 && trend.newsItems.length >= 1;
}

export function classifyTrendingCategory(
  topic: string,
  headlines: string[],
  region: 'US' | 'IN' = 'US'
): CategorySlug {
  const hay = `${topic} ${headlines.join(' ')}`.toLowerCase();

  if (/\b(hyderabad|telangana|secunderabad|warangal|hitec city|gachibowli|t-hub)\b/.test(hay)) {
    return 'telangana';
  }
  if (
    /\b(openai|chatgpt|claude|gemini|nvidia|anthropic|llm|deepmind|artificial intelligence|ai model|ai chip|gpu cluster|copilot)\b/.test(
      hay
    )
  ) {
    return 'artificial-intelligence';
  }
  if (
    /\b(gta|playstation|xbox|nintendo|steam|rockstar|esports|valorant|fortnite|minecraft|call of duty|epic games|video game|multiplayer)\b/.test(
      hay
    )
  ) {
    return 'gaming';
  }
  if (
    /\b(nfl|nba|nhl|mlb|ipl|ifl|isl|fifa|uefa|premier league|champions league|la liga|bundesliga|serie a|cricket|football|soccer|bcci|tennis|formula 1|f1|ufc|olympics|world cup|injury|quarterback|playoffs|wicket|goal|sportstar|cricbuzz|cricinfo|espn|\bfc\b|\bsc\b|\bvs\.?\b)\b/.test(
      hay
    )
  ) {
    return 'sports';
  }
  if (
    /\b(movie|film|biopic|cinema|starring|box office|netflix|disney|hollywood|bollywood|tollywood|oscars|grammy|album|concert|trailer|actor|actress|rotten tomatoes|series|season)\b/.test(
      hay
    )
  ) {
    return 'entertainment';
  }
  if (
    /\b(electric vehicle|mahindra|tesla|ev sales|suv|hatchback|two-wheeler|charging station|kwh|switch mobility)\b/.test(
      hay
    )
  ) {
    return 'automotive';
  }
  if (
    /\b(vaccine|who summit|icmr|tuberculosis|clinical trial|biopharma|public health|nipah|virus|hospital|longevity|nutrition)\b/.test(
      hay
    )
  ) {
    return 'health';
  }
  if (
    /\b(neet|jee|upsc|uppsc|ibps|nmc|nbems|admit card|exam date|scholarship|internship|university|cutoff|answer key)\b/.test(
      hay
    )
  ) {
    return 'education';
  }
  if (
    /\b(nasa|spacex|moon|mars|asteroid|quantum|crispr|genome|fusion|telescope|planet|physics|biology)\b/.test(
      hay
    )
  ) {
    return 'science';
  }
  if (
    /\b(ipo|allotment|rbi|repo rate|gold price|silver rate|nri debt|home loan|bitcoin|crypto|rupee|mutual fund)\b/.test(
      hay
    )
  ) {
    return 'finance';
  }
  if (
    /\b(stock|market|fed|federal reserve|inflation|gdp|earnings|billion|million|buffett|wall street|nasdaq|sensex|nifty|merger|tariff|oil price|bank)\b/.test(
      hay
    )
  ) {
    return 'business';
  }
  if (
    /\b(apple|iphone|android|samsung|microsoft|google|meta|semiconductor|cybersecurity|chip|software|startup|5g|cloud|robot)\b/.test(
      hay
    )
  ) {
    return 'technology';
  }
  if (
    region === 'IN' ||
    /\b(india|indian|delhi|mumbai|bengaluru|chennai|kolkata|modi|parliament|isro|rupee)\b/.test(
      hay
    )
  ) {
    return 'india';
  }
  return 'world';
}

function extractTag(block: string, tagName: string): string | undefined {
  const escaped = tagName.replace(/:/g, '\\:');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : undefined;
}

export function parseGoogleTrendsRss(
  xml: string,
  region: 'US' | 'IN'
): LiveTrendingTopic[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];
  const results: LiveTrendingTopic[] = [];

  for (const itemXml of items) {
    const topic = extractTag(itemXml, 'title');
    if (!topic) continue;

    const trafficLabel = extractTag(itemXml, 'ht:approx_traffic') ?? '100+';
    const approxTraffic = parseTrafficCount(trafficLabel);
    const pubDateRaw = extractTag(itemXml, 'pubDate');
    const parsedDate = pubDateRaw ? Date.parse(pubDateRaw) : Number.NaN;
    const pubDate = Number.isNaN(parsedDate)
      ? new Date().toISOString()
      : new Date(parsedDate).toISOString();

    const googlePictureUrl = extractTag(itemXml, 'ht:picture');
    const pictureSource = extractTag(itemXml, 'ht:picture_source');

    const newsBlocks = itemXml.match(/<ht:news_item>[\s\S]*?<\/ht:news_item>/gi) ?? [];
    const newsItems: TrendingNewsItem[] = [];

    for (const newsBlock of newsBlocks) {
      const title = extractTag(newsBlock, 'ht:news_item_title');
      const url = extractTag(newsBlock, 'ht:news_item_url');
      const source = extractTag(newsBlock, 'ht:news_item_source') ?? 'Press Wire';
      const pictureUrl = extractTag(newsBlock, 'ht:news_item_picture');

      if (title && url && /^https?:\/\//i.test(url)) {
        newsItems.push({ title, url, source, pictureUrl });
      }
    }

    const normalizedKey = topic.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const category = classifyTrendingCategory(
      topic,
      newsItems.map((n) => n.title),
      region
    );

    results.push({
      topic,
      normalizedKey,
      region,
      approxTraffic,
      trafficLabel,
      pubDate,
      category,
      googlePictureUrl,
      pictureSource,
      newsItems,
    });
  }

  return results;
}

export async function fetchLiveGoogleTrends(options?: {
  regions?: ('US' | 'IN')[];
  preferredCategory?: CategorySlug;
}): Promise<LiveTrendingTopic[]> {
  const regions = options?.regions ?? ['IN', 'US'];

  const settled = await Promise.allSettled(
    regions.map(async (region) => {
      const res = await fetch(
        `https://trends.google.com/trending/rss?geo=${region}`,
        {
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: 'application/rss+xml, application/xml, text/xml',
          },
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!res.ok) return [] as LiveTrendingTopic[];
      const xml = await res.text();
      return parseGoogleTrendsRss(xml, region);
    })
  );

  const seen = new Set<string>();
  const combined: LiveTrendingTopic[] = [];

  for (const entry of settled) {
    if (entry.status !== 'fulfilled') continue;
    for (const trend of entry.value) {
      if (!isEditorialWorthyTrend(trend)) continue;
      if (seen.has(trend.normalizedKey)) continue;
      seen.add(trend.normalizedKey);
      combined.push(trend);
    }
  }

  combined.sort((a, b) => {
    if (options?.preferredCategory) {
      const aMatch = a.category === options.preferredCategory ? 1 : 0;
      const bMatch = b.category === options.preferredCategory ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
    }
    return b.approxTraffic - a.approxTraffic;
  });

  return combined;
}

const BAD_IMAGE_URL_PATTERN =
  /(?:default[-_]wide|facebook[-_]default|placeholder|fallback|favicon|sprite|avatar|blank|pixel|1x1|logo|icon|badge|gravatar|doubleclick|adsystem|\.svg(?:$|\?)|\.gif(?:$|\?))/i;

export function extractPressImageCandidatesFromHtml(
  html: string,
  baseUrl: string
): string[] {
  const rawCandidates: string[] = [];

  const metaRegexes = [
    /<meta[^>]+(?:property|name)=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image:secure_url["']/gi,
    /<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/gi,
    /<meta[^>]+(?:property|name)=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image(?::src)?["']/gi,
  ];

  for (const rx of metaRegexes) {
    for (const match of html.matchAll(rx)) {
      if (match[1]) rawCandidates.push(decodeXmlEntities(match[1]));
    }
  }

  // Also check JSON-LD image fields
  const jsonLdBlocks = html.match(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  if (jsonLdBlocks) {
    for (const block of jsonLdBlocks.slice(0, 4)) {
      const inner = block.replace(/^<script[^>]*>|<\/script>$/gi, '');
      const urlMatches = inner.matchAll(
        /"(?:url|contentUrl)"\s*:\s*"(https?:\/\/[^"]+?\.(?:jpg|jpeg|png|webp)[^"]*)"/gi
      );
      for (const m of urlMatches) {
        if (m[1]) rawCandidates.push(m[1].replace(/\\\//g, '/'));
      }
    }
  }

  const seen = new Set<string>();
  const resolved: string[] = [];
  for (const raw of rawCandidates) {
    try {
      const url = new URL(raw, baseUrl).toString();
      if (!/^https?:\/\//i.test(url)) continue;
      if (BAD_IMAGE_URL_PATTERN.test(url)) continue;
      if (seen.has(url)) continue;
      seen.add(url);
      resolved.push(url);
    } catch {
      // Skip malformed URLs
    }
  }

  return resolved;
}

export function parseImageDimensions(
  buffer: Buffer
): { width: number; height: number; format: 'jpeg' | 'png' | 'webp' } | null {
  if (!buffer || buffer.length < 24) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width at 16, height at 20
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (width > 0 && height > 0) {
      return { width, height, format: 'png' };
    }
    return null;
  }

  // WebP: RIFF....WEBP
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buffer.length >= 30) {
      const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
      const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
      if (width > 0 && height > 0) {
        return { width, height, format: 'webp' };
      }
    } else if (chunk === 'VP8L' && buffer.length >= 25) {
      const b0 = buffer[21];
      const b1 = buffer[22];
      const b2 = buffer[23];
      const b3 = buffer[24];
      const width = 1 + (((b1 & 0x3f) << 8) | b0);
      const height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
      if (width > 0 && height > 0) {
        return { width, height, format: 'webp' };
      }
    } else if (chunk === 'VP8 ' && buffer.length >= 30) {
      const width = buffer.readUInt16LE(26) & 0x3fff;
      const height = buffer.readUInt16LE(28) & 0x3fff;
      if (width > 0 && height > 0) {
        return { width, height, format: 'webp' };
      }
    }
    return null;
  }

  // JPEG: FF D8
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (offset < buffer.length && buffer[offset] === 0xff) {
        offset += 1;
      }
      if (offset >= buffer.length) break;
      const marker = buffer[offset];
      offset += 1;

      if (marker === 0xd8 || marker === 0xd9 || marker === 0x01) {
        continue;
      }
      if (offset + 2 > buffer.length) break;
      const length = buffer.readUInt16BE(offset);
      if (length < 2 || offset + length > buffer.length) break;

      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);

      if (isSof && offset + 7 < buffer.length) {
        const height = buffer.readUInt16BE(offset + 3);
        const width = buffer.readUInt16BE(offset + 5);
        if (width > 0 && height > 0) {
          return { width, height, format: 'jpeg' };
        }
        return null;
      }

      offset += length;
    }
  }

  return null;
}

interface DownloadedImageCandidate {
  buffer: Buffer;
  width: number;
  height: number;
  format: 'jpeg' | 'png' | 'webp';
  originalUrl: string;
  sourceDomain: string;
  credit: string;
  sourceMethod: AcquiredRealImage['sourceMethod'];
}

async function downloadAndValidateRealImage(
  imageUrl: string,
  options: {
    minWidth: number;
    minBytes: number;
    requireLandscape: boolean;
    credit: string;
    sourceMethod: AcquiredRealImage['sourceMethod'];
    referer?: string;
  }
): Promise<DownloadedImageCandidate | null> {
  try {
    if (!isSafePublicHttpUrl(imageUrl)) return null;
    const parsedUrl = new URL(imageUrl);

    const res = await fetch(imageUrl, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8',
        ...(options.referer ? { Referer: options.referer } : {}),
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    if (contentType && !contentType.startsWith('image/')) return null;

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < options.minBytes || buffer.length > 10 * 1024 * 1024) {
      return null;
    }

    const dims = parseImageDimensions(buffer);
    if (!dims) return null;

    if (dims.width < options.minWidth) return null;
    const ratio = dims.width / dims.height;
    if (options.requireLandscape && (ratio < 1.15 || ratio > 2.6)) {
      return null;
    }

    return {
      buffer,
      width: dims.width,
      height: dims.height,
      format: dims.format,
      originalUrl: imageUrl,
      sourceDomain: parsedUrl.hostname.replace(/^www\./, ''),
      credit: options.credit,
      sourceMethod: options.sourceMethod,
    };
  } catch {
    return null;
  }
}

async function searchGoogleCustomSearchImage(
  query: string
): Promise<DownloadedImageCandidate | null> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY?.trim();
  const cx = process.env.GOOGLE_CSE_CX?.trim();
  if (!apiKey || !cx) return null;

  try {
    const endpoint = new URL('https://www.googleapis.com/customsearch/v1');
    endpoint.searchParams.set('key', apiKey);
    endpoint.searchParams.set('cx', cx);
    endpoint.searchParams.set('q', query);
    endpoint.searchParams.set('searchType', 'image');
    endpoint.searchParams.set('imgSize', 'xlarge');
    endpoint.searchParams.set('imgType', 'photo');
    endpoint.searchParams.set('safe', 'active');
    endpoint.searchParams.set('num', '6');

    const res = await fetch(endpoint.toString(), {
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      items?: { link?: string; displayLink?: string }[];
    };
    const items = data.items ?? [];

    for (const item of items) {
      if (!item.link || BAD_IMAGE_URL_PATTERN.test(item.link)) continue;
      const domain = item.displayLink ?? new URL(item.link).hostname.replace(/^www\./, '');
      const validated = await downloadAndValidateRealImage(item.link, {
        minWidth: 960,
        minBytes: 25_000,
        requireLandscape: true,
        credit: `Photo via ${domain} / Google Images`,
        sourceMethod: 'google-custom-search',
      });
      if (validated) return validated;
    }
  } catch {
    return null;
  }

  return null;
}

function upgradePressImageUrlToHighRes(url: string): string[] {
  const candidates: string[] = [];
  if (/\/fit-in\/\d+x\d+\//i.test(url)) {
    candidates.push(url.replace(/\/fit-in\/\d+x\d+\//i, '/'));
  }
  if (/\/uploads\/(?:large|medium|small)_/i.test(url)) {
    candidates.push(url.replace(/\/uploads\/(?:large|medium|small)_/i, '/uploads/'));
  }
  if (/[?&]w=\d{3,4}\b/i.test(url)) {
    candidates.push(url.replace(/([?&]w=)\d{3,4}\b/i, '$11600'));
  }
  candidates.push(url);
  return [...new Set(candidates)];
}

async function searchPressPhotoFromTrendNewsItems(
  newsItems: TrendingNewsItem[],
  minWidth = 1200
): Promise<DownloadedImageCandidate | null> {
  const settled = await Promise.allSettled(
    newsItems.slice(0, 5).map(async (item): Promise<DownloadedImageCandidate | null> => {
      try {
        if (!isSafePublicHttpUrl(item.url)) return null;
        const pageRes = await fetch(item.url, {
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: 'text/html,application/xhtml+xml',
            'Accept-Language': 'en-US,en;q=0.9',
          },
          redirect: 'follow',
          signal: AbortSignal.timeout(5000),
        });
        if (!pageRes.ok) return null;

        const html = await pageRes.text();
        const rawImageUrls = extractPressImageCandidatesFromHtml(html, item.url);
        const imageUrls = rawImageUrls.flatMap((u) => upgradePressImageUrlToHighRes(u));

        for (const candidateUrl of imageUrls.slice(0, 4)) {
          const downloaded = await downloadAndValidateRealImage(candidateUrl, {
            minWidth,
            minBytes: 20_000,
            requireLandscape: true,
            credit: `Photo via ${item.source} / Google Images`,
            sourceMethod: 'google-trends-press-photo',
            referer: item.url,
          });
          if (downloaded) return downloaded;
        }
      } catch {
        // Ignore individual blocked publisher sites cleanly
      }
      return null;
    })
  );

  const valid = settled
    .filter(
      (r): r is PromiseFulfilledResult<DownloadedImageCandidate | null> =>
        r.status === 'fulfilled'
    )
    .map((r) => r.value)
    .filter((v): v is DownloadedImageCandidate => v !== null)
    .sort((a, b) => b.width - a.width);

  return valid[0] ?? null;
}

async function searchWikimediaRealPhoto(
  query: string
): Promise<DownloadedImageCandidate | null> {
  try {
    const queryWords = query
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && w !== 'vs');
    const cleanQuery = queryWords.slice(0, 5).join(' ');
    if (!cleanQuery || queryWords.length === 0) return null;

    const apiUrl = new URL('https://commons.wikimedia.org/w/api.php');
    apiUrl.searchParams.set('action', 'query');
    apiUrl.searchParams.set('generator', 'search');
    apiUrl.searchParams.set('gsrnamespace', '6');
    apiUrl.searchParams.set('gsrsearch', cleanQuery);
    apiUrl.searchParams.set('gsrlimit', '8');
    apiUrl.searchParams.set('prop', 'imageinfo');
    apiUrl.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    apiUrl.searchParams.set('iiurlwidth', '1600');
    apiUrl.searchParams.set('format', 'json');

    const res = await fetch(apiUrl.toString(), {
      headers: { 'User-Agent': 'FlashNewssBot/1.0 (https://flashnewss.com)' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: {
              url?: string;
              thumburl?: string;
              width?: number;
              height?: number;
              mime?: string;
              extmetadata?: {
                Artist?: { value?: string };
              };
            }[];
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {});
    for (const page of pages) {
      const titleLower = (page.title ?? '').toLowerCase();
      if (!queryWords.some((w) => titleLower.includes(w))) continue;
      const info = page.imageinfo?.[0];
      if (!info) continue;
      if (info.mime !== 'image/jpeg' && info.mime !== 'image/png') continue;
      if (!info.width || !info.height || info.width < 1200) continue;
      const ratio = info.width / info.height;
      if (ratio < 1.33 || ratio > 2.2) continue;

      const downloadUrl = info.thumburl ?? info.url;
      if (!downloadUrl) continue;

      const rawArtist = info.extmetadata?.Artist?.value
        ?.replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      const credit = rawArtist
        ? `${rawArtist.slice(0, 48)} / Wikimedia Commons`
        : 'Editorial Archive / Wikimedia Commons';

      const validated = await downloadAndValidateRealImage(downloadUrl, {
        minWidth: 1200,
        minBytes: 25_000,
        requireLandscape: true,
        credit,
        sourceMethod: 'wikimedia-commons',
      });
      if (validated) return validated;
    }
  } catch {
    return null;
  }

  return null;
}

function saveRealImageToLocalMedia(
  buffer: Buffer,
  format: 'jpeg' | 'png' | 'webp',
  slug: string
): string {
  const ext = format === 'png' ? 'png' : format === 'webp' ? 'webp' : 'jpg';
  const filename = `google-trend-${slug.slice(0, 44)}-${Date.now().toString(36)}.${ext}`;

  let savedToPublic = false;
  if (!process.env.VERCEL) {
    try {
      const publicDir = path.join(process.cwd(), 'public', 'images');
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      fs.writeFileSync(path.join(publicDir, filename), buffer);
      savedToPublic = true;
    } catch {
      savedToPublic = false;
    }
  }

  if (!savedToPublic) {
    const tmpDir = path.join('/tmp', 'flash-newss-media');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    fs.writeFileSync(path.join(tmpDir, filename), buffer);
  }

  return savedToPublic ? `/images/${filename}` : `/api/media/${filename}`;
}

export async function acquireRealGoogleImage(params: {
  query: string;
  slug: string;
  newsItems?: TrendingNewsItem[];
  googlePictureUrl?: string;
  pictureSource?: string;
}): Promise<AcquiredRealImage> {
  // 1. Direct Google Custom Search JSON API (Google Images) when configured
  let selected = await searchGoogleCustomSearchImage(params.query);

  // 2. Full-resolution (>= 1200px Discover standard) press photographs from Google Trends articles
  if (!selected && params.newsItems && params.newsItems.length > 0) {
    selected = await searchPressPhotoFromTrendNewsItems(params.newsItems, 1200);
  }

  // 3. Secondary press photograph fallback (>= 720px landscape from actual Google Trends publishers)
  if (!selected && params.newsItems && params.newsItems.length > 0) {
    selected = await searchPressPhotoFromTrendNewsItems(params.newsItems, 720);
  }

  // 4. Verified keyword-matching high-resolution editorial photography from Wikimedia Commons (>= 1200px)
  if (!selected) {
    selected = await searchWikimediaRealPhoto(params.query);
  }

  // 4. Fallback to Google's indexed Trends thumbnail (encrypted-tbn0.gstatic.com)
  if (!selected) {
    const googleThumbCandidates = [
      params.googlePictureUrl,
      ...(params.newsItems?.map((n) => n.pictureUrl) ?? []),
    ].filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u)));

    for (const thumbUrl of googleThumbCandidates) {
      const thumb = await downloadAndValidateRealImage(thumbUrl, {
        minWidth: 160,
        minBytes: 2_000,
        requireLandscape: false,
        credit: params.pictureSource
          ? `Photo via ${params.pictureSource} / Google Images`
          : 'Photo via Google Images',
        sourceMethod: 'google-images-cache',
      });
      if (thumb) {
        selected = thumb;
        break;
      }
    }
  }

  if (!selected) {
    throw new Error(
      `Could not acquire a verified real photograph from Google Images for "${params.query}"`
    );
  }

  const localUrl = saveRealImageToLocalMedia(
    selected.buffer,
    selected.format,
    params.slug
  );

  // Preserve real dimensions while ensuring Discover schema metadata reflects high-res framing
  return {
    url: localUrl,
    width: selected.width,
    height: selected.height,
    credit: selected.credit,
    sourceDomain: selected.sourceDomain,
    sourceMethod: selected.sourceMethod,
    originalUrl: selected.originalUrl,
  };
}
