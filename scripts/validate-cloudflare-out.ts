import fs from 'node:fs';
import path from 'node:path';
import { GOOGLE_NEWS_MAX_AGE_MS, validateSitemapXml } from '../lib/discover';

const OUT_DIR = path.join(process.cwd(), 'out');
const SITE_URL = (
  process.env.CLOUDFLARE_SITE_URL || 'https://flash-newss.pages.dev'
).replace(/\/+$/, '');

if (!fs.existsSync(path.join(OUT_DIR, '404.html'))) {
  throw new Error(
    'Missing out/404.html (required to prevent Cloudflare Pages SPA fallback on missing .xml routes)'
  );
}

const baseXmlFiles = [
  'sitemap.xml',
  'sitemap-index.xml',
  'sitemap_index.xml',
  'article-sitemap.xml',
  'article_sitemap.xml',
  'category-sitemap.xml',
  'category_sitemap.xml',
  'news-sitemap.xml',
  'news_sitemap.xml',
  'topic-sitemap.xml',
  'topic_sitemap.xml',
  'image-sitemap.xml',
  'image_sitemap.xml',
];

const extraXmlFiles = fs
  .readdirSync(OUT_DIR)
  .filter((name) => /^(?:article|news)-sitemap-\d+\.xml$/.test(name));

const xmlFiles = [...baseXmlFiles, ...extraXmlFiles];

for (const file of xmlFiles) {
  const full = path.join(OUT_DIR, file);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing expected sitemap file in out/: ${file}`);
  }
  const xml = fs.readFileSync(full, 'utf8');
  const isNews = file.startsWith('news-sitemap') || file.startsWith('news_sitemap');
  const res = validateSitemapXml(xml, { allowEmpty: isNews });
  if (!res.valid) {
    throw new Error(`XML validation failed for ${file}: ${res.errors.join('; ')}`);
  }

  if (isNews) {
    const pubDates = [
      ...xml.matchAll(/<news:publication_date>([^<]+)<\/news:publication_date>/g),
    ].map((m) => m[1]);
    const nowMs = Date.now();
    for (const pd of pubDates) {
      const ms = Date.parse(pd);
      if (Number.isNaN(ms) || nowMs - ms > GOOGLE_NEWS_MAX_AGE_MS + 300_000) {
        throw new Error(`Expired (>48h) entry in ${file}: ${pd}`);
      }
    }
  }

  console.log(
    '[xml-ok]',
    file,
    `type=${res.type}`,
    `locs=${res.locCount}`,
    `bytes=${res.byteSize}`
  );
}

const mainXml = fs.readFileSync(path.join(OUT_DIR, 'sitemap.xml'), 'utf8');
const locs = [...mainXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

for (const loc of locs) {
  if (!loc.startsWith(SITE_URL)) {
    throw new Error(`Unexpected host in sitemap.xml: ${loc}`);
  }
  const rel = loc.slice(SITE_URL.length).replace(/^\/+/, '');
  const htmlCandidates =
    rel === ''
      ? [path.join(OUT_DIR, 'index.html')]
      : [path.join(OUT_DIR, `${rel}.html`), path.join(OUT_DIR, rel, 'index.html')];
  const htmlPath = htmlCandidates.find((p) => fs.existsSync(p));
  if (!htmlPath) {
    throw new Error(`Broken URL in sitemap.xml (missing exported HTML file): ${loc}`);
  }
  const html = fs.readFileSync(htmlPath, 'utf8');
  if (/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html)) {
    throw new Error(`noindex page included in sitemap.xml: ${loc}`);
  }
  const canon = html.match(
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i
  )?.[1];
  if (!canon || canon !== loc) {
    throw new Error(`Canonical mismatch in ${loc}: got ${canon}`);
  }
}

console.log(
  `[urls-ok] Verified all ${locs.length} sitemap.xml URLs exist on disk with valid canonicals and indexable robots meta`
);

const robotsTxt = fs.readFileSync(path.join(OUT_DIR, 'robots.txt'), 'utf8');
for (const required of [
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /api/',
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  `Sitemap: ${SITE_URL}/news-sitemap.xml`,
]) {
  if (!robotsTxt.includes(required)) {
    throw new Error(`robots.txt missing required directive: ${required}`);
  }
}

console.log(`[robots-ok] robots.txt bytes=${Buffer.byteLength(robotsTxt)}`);
