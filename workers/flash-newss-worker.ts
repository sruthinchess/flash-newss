interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv {
  ASSETS: AssetsFetcher;
}

const XML_SITEMAP_RE =
  /^\/(?:sitemap|sitemap-index|sitemap_index|article-sitemap(?:-\d+)?|article_sitemap|category-sitemap|category_sitemap|news-sitemap(?:-\d+)?|news_sitemap|topic-sitemap|topic_sitemap|image-sitemap|image_sitemap)\.xml$/i;

const TRAILING_SLASH_REDIRECTS: Record<string, string> = {
  '/sitemap': '/sitemap.xml',
  '/sitemap/': '/sitemap.xml',
  '/robots.txt/': '/robots.txt',
  '/ads.txt/': '/ads.txt',
  '/llms.txt/': '/llms.txt',
  '/llms-full.txt/': '/llms-full.txt',
  '/feed.xml/': '/feed.xml',
  '/atom.xml/': '/atom.xml',
  '/feed.json/': '/feed.json',
};

function applySecurityHeaders(headers: Headers): void {
  headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    const exactRedirect = TRAILING_SLASH_REDIRECTS[pathname];
    if (exactRedirect) {
      return Response.redirect(`${url.origin}${exactRedirect}${url.search}`, 301);
    }

    if (pathname.endsWith('.xml/')) {
      const target = pathname.slice(0, -1);
      return Response.redirect(`${url.origin}${target}${url.search}`, 301);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    applySecurityHeaders(headers);

    if (pathname.endsWith('.xml') && assetResponse.status === 404) {
      headers.set('Content-Type', 'text/plain; charset=utf-8');
      headers.set('Cache-Control', 'no-store');
      headers.delete('X-Robots-Tag');
      return new Response('404 Not Found', { status: 404, headers });
    }

    if (XML_SITEMAP_RE.test(pathname)) {
      headers.set('Content-Type', 'application/xml; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      headers.set('Access-Control-Allow-Origin', '*');
      headers.delete('X-Robots-Tag');
    } else if (pathname === '/robots.txt') {
      headers.set('Content-Type', 'text/plain; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
      headers.delete('X-Robots-Tag');
    } else if (
      pathname === '/ads.txt' ||
      pathname === '/llms.txt' ||
      pathname === '/llms-full.txt' ||
      pathname === '/indexnow-key.txt' ||
      pathname === '/f7a9c4e2b81d405693c1e7a2b5d8f014.txt'
    ) {
      headers.set('Content-Type', 'text/plain; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=3600');
      headers.delete('X-Robots-Tag');
    } else if (pathname === '/feed.xml') {
      headers.set('Content-Type', 'application/rss+xml; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
      headers.delete('X-Robots-Tag');
    } else if (pathname === '/atom.xml') {
      headers.set('Content-Type', 'application/atom+xml; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
      headers.delete('X-Robots-Tag');
    } else if (pathname === '/feed.json') {
      headers.set('Content-Type', 'application/feed+json; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
      headers.delete('X-Robots-Tag');
    } else if (pathname.startsWith('/api/')) {
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=300, must-revalidate');
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    } else if (pathname.startsWith('/admin')) {
      headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    } else if (pathname.startsWith('/images/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('X-Robots-Tag', 'index, follow');
    } else if (pathname.startsWith('/_next/static/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (
      assetResponse.status >= 200 &&
      assetResponse.status < 300 &&
      (headers.get('Content-Type') || '').includes('text/html')
    ) {
      headers.set(
        'X-Robots-Tag',
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      );
    }

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};

export default worker;
