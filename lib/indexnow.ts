import { getSiteUrl } from './discover';

export interface IndexNowSubmissionResult {
  ok: boolean;
  configured: boolean;
  endpoint: string;
  status: number;
  submittedCount: number;
  keyLocation?: string;
  message: string;
}

export const DEFAULT_INDEXNOW_KEY = 'f7a9c4e2b81d405693c1e7a2b5d8f014';

export function getIndexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim() || DEFAULT_INDEXNOW_KEY;
  if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    return null;
  }
  return key;
}

/**
 * Submits changed URLs via the official IndexNow protocol (Bing, Yandex, Seznam, Naver).
 * Never uses Google's Indexing API for ordinary news articles (Google discovers news via
 * XML/News sitemaps and WebSub RSS feeds per official Google Search Central guidelines).
 */
export async function submitUrlsToIndexNow(
  urls: string[]
): Promise<IndexNowSubmissionResult> {
  const key = getIndexNowKey();
  const siteUrl = getSiteUrl();
  const endpoint = 'https://api.indexnow.org/indexnow';

  if (!key) {
    return {
      ok: false,
      configured: false,
      endpoint,
      status: 0,
      submittedCount: 0,
      message:
        'INDEXNOW_KEY is not configured in server environment variables. Set INDEXNOW_KEY to enable live Bing/Yandex IndexNow pings.',
    };
  }

  let host: string;
  try {
    host = new URL(siteUrl).host;
  } catch {
    host = 'flash-newss.sandya-designs.workers.dev';
  }

  const normalizedUrls = Array.from(
    new Set(urls.filter((u) => typeof u === 'string' && u.startsWith(siteUrl)))
  );

  if (normalizedUrls.length === 0) {
    return {
      ok: false,
      configured: true,
      endpoint,
      status: 0,
      submittedCount: 0,
      message: 'No valid canonical URLs provided for IndexNow submission.',
    };
  }

  const keyLocation = `${siteUrl}/${key}.txt`;
  const BATCH_SIZE = 10000;
  let totalSubmitted = 0;
  let lastStatus = 0;

  try {
    for (let i = 0; i < normalizedUrls.length; i += BATCH_SIZE) {
      const batch = normalizedUrls.slice(i, i + BATCH_SIZE);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify({
          host,
          key,
          keyLocation,
          urlList: batch,
        }),
        signal: AbortSignal.timeout(8000),
      });

      lastStatus = res.status;
      if (res.status === 200 || res.status === 202) {
        totalSubmitted += batch.length;
      } else {
        return {
          ok: false,
          configured: true,
          endpoint,
          status: res.status,
          submittedCount: totalSubmitted,
          keyLocation,
          message: `IndexNow returned HTTP ${res.status} on batch ${Math.floor(i / BATCH_SIZE) + 1}. Ensure keyLocation (${keyLocation}) is reachable on the verified production host.`,
        };
      }
    }

    return {
      ok: true,
      configured: true,
      endpoint,
      status: lastStatus,
      submittedCount: totalSubmitted,
      keyLocation,
      message: `Submitted ${totalSubmitted} URL(s) to IndexNow across ${Math.ceil(normalizedUrls.length / BATCH_SIZE)} batch(es) (HTTP ${lastStatus}).`,
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      endpoint,
      status: 0,
      submittedCount: totalSubmitted,
      keyLocation,
      message:
        err instanceof Error
          ? `IndexNow submission failed: ${err.message}`
          : 'IndexNow submission timed out.',
    };
  }
}
