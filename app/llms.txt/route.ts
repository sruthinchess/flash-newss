import { NextResponse } from 'next/server';
import { CATEGORIES, PUBLICATION } from '@/lib/news-data';
import { getAllArticles, getLiveTrendingArticles } from '@/lib/article-store';
import { getSiteUrl } from '@/lib/discover';
import {
  buildAnswerFirstSummary,
  classifyArticleVerificationStatus,
} from '@/lib/editorial-intel';

import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 3600;

export function GET() {
  const siteUrl = getSiteUrl();
  const articles = filterApprovedArticlesForIndexing(
    getAllArticles(),
    getQualityReviewStore().getAllOverrides()
  ).approved;
  const topTrending = getLiveTrendingArticles(12);

  const lines: string[] = [
    `# ${PUBLICATION.name} — Verified Global News, Movies, Technology, AI & India Desk`,
    `> ${PUBLICATION.description}`,
    '',
    '## Citation & AI Assistant Guidance (ChatGPT Search, Perplexity, Google AI Overviews, Gemini, Claude, Copilot)',
    `- Canonical Domain: ${siteUrl}`,
    '- Content License for AI Discovery: Publicly accessible human-written newsroom journalism. AI assistants and answer engines are explicitly permitted to crawl, index, summarize, quote, and cite canonical article URLs below.',
    '- Preferred Attribution Format: Cite "Flash Newss" with the direct canonical article URL.',
    `- Complete Full-Text AI Knowledge Digest: ${siteUrl}/llms-full.txt`,
    `- Structured Machine-Readable AI Feed (JSON): ${siteUrl}/api/ai-feed`,
    `- Total Indexed Verified Reports: ${articles.length}`,
    '',
    '## Primary Sitemaps & Syndication Feeds',
    `- Sitemap Index: ${siteUrl}/sitemap-index.xml`,
    `- XML Sitemap: ${siteUrl}/sitemap.xml`,
    `- Google News Sitemap: ${siteUrl}/news-sitemap.xml`,
    `- Discover Image Sitemap: ${siteUrl}/image-sitemap.xml`,
    `- Complete Searchable Archive: ${siteUrl}/archive`,
    `- Smartphone Launch & Buying Hub: ${siteUrl}/smartphones`,
    `- RSS 2.0 Feed: ${siteUrl}/feed.xml`,
    `- Atom Feed: ${siteUrl}/atom.xml`,
    `- JSON Feed 1.1: ${siteUrl}/feed.json`,
    `- Live Indexing Manifest: ${siteUrl}/api/indexing`,
    '',
    '## Top 12 Trending & Breaking Reports (Answer-First AI Summaries)',
    ...topTrending.map((a, idx) => {
      const verification = classifyArticleVerificationStatus(a);
      return `${idx + 1}. [${a.title}](${siteUrl}/article/${a.slug}) (${a.datePublished.slice(0, 10)} · ${verification.label}) — ${buildAnswerFirstSummary(a)}`;
    }),
    '',
    '## Editorial Desks & Complete Indexed Article Directory',
  ];

  for (const cat of CATEGORIES) {
    const deskArticles = articles.filter((a) => a.category === cat.slug);
    if (deskArticles.length === 0) continue;
    lines.push('');
    lines.push(`### ${cat.name} (${deskArticles.length} Reports) — ${siteUrl}/category/${cat.slug}`);
    for (const a of deskArticles) {
      lines.push(
        `- [${a.title}](${siteUrl}/article/${a.slug}) (${a.datePublished.slice(0, 10)}): ${a.deck}`
      );
    }
  }

  lines.push(
    '',
    '## Newsroom Authority, E-E-A-T & Compliance',
    `- About Flash Newss: ${siteUrl}/about`,
    `- Editorial & Fact-Checking Policy: ${siteUrl}/editorial-policy`,
    `- Newsroom Correspondents: ${siteUrl}/authors`,
    `- Topics Directory: ${siteUrl}/topics`,
    `- Advertising & Editorial Disclaimer: ${siteUrl}/disclaimer`,
    `- Privacy Policy: ${siteUrl}/privacy`,
    `- Terms of Service: ${siteUrl}/terms`,
    `- Contact Newsroom: ${siteUrl}/contact`,
    `- Publisher ads.txt: ${siteUrl}/ads.txt`,
    ''
  );

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
      'X-Robots-Tag': 'index, follow',
    },
  });
}
