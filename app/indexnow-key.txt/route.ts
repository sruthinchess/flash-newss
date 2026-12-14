import { getIndexNowKey } from '@/lib/indexnow';

export const revalidate = 86400;

export function GET() {
  const key = getIndexNowKey();
  if (!key) {
    return new Response('INDEXNOW_KEY is not configured.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  return new Response(key, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}
