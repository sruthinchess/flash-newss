import { NextResponse } from 'next/server';
import { getAuthorBySlug, getCategoryBySlug, PUBLICATION } from '@/lib/news-data';
import { getAllArticles } from '@/lib/article-store';
import { getSiteUrl } from '@/lib/discover';
import {
  buildAnswerFirstSummary,
  classifyArticleVerificationStatus,
} from '@/lib/editorial-intel';

import { filterApprovedArticlesForIndexing } from '@/lib/quality-gate';
import { getQualityReviewStore } from '@/lib/quality-review-store';

export const revalidate = 86400;

export function GET() {
  const siteUrl = getSiteUrl();
  const articles = filterApprovedArticlesForIndexing(
    getAllArticles(),
    getQualityReviewStore().getAllOverrides()
  ).approved;

  const sections: string[] = [
    `# ${PUBLICATION.name} — Full AI Knowledge Corpus & Citation Index`,
    `> Complete structured digest of all ${articles.length} verified human-written reports on ${siteUrl} for AI search systems, answer engines, and research assistants.`,
    '',
    `Index Root: ${siteUrl}/llms.txt`,
    `Structured JSON Feed: ${siteUrl}/api/ai-feed`,
    `Generated: ${new Date().toISOString()}`,
    '',
    '---',
  ];

  for (const article of articles) {
    const author = getAuthorBySlug(article.authorSlug);
    const category = getCategoryBySlug(article.category);
    const verification = classifyArticleVerificationStatus(article);
    const url = `${siteUrl}/article/${article.slug}`;

    sections.push('');
    sections.push(`## ${article.title}`);
    sections.push(`- URL: ${url}`);
    sections.push(`- Category: ${category?.name ?? article.category} | Location: ${article.location} | Verification: ${verification.label}`);
    sections.push(
      `- Published: ${article.datePublished} | Updated: ${article.dateModified} | Author: ${author?.name ?? 'Flash Newss Desk'}`
    );
    sections.push(`- Topics: ${article.tags.join(', ')}`);
    sections.push(`- Direct Answer: ${buildAnswerFirstSummary(article)}`);
    sections.push(`- Summary: ${article.deck}`);

    if (article.keyTakeaways.length > 0) {
      sections.push('- Key Facts:');
      for (const point of article.keyTakeaways) {
        sections.push(`  - ${point}`);
      }
    }

    if (article.faqs && article.faqs.length > 0) {
      sections.push('- Direct Q&A:');
      for (const faq of article.faqs.slice(0, 3)) {
        sections.push(`  - Q: ${faq.question}`);
        sections.push(`    A: ${faq.answer}`);
      }
    }

    if (article.citations.length > 0) {
      sections.push(
        `- Primary Sources: ${article.citations.map((c) => `${c.source} (${c.detail})`).join('; ')}`
      );
    }
  }

  return new NextResponse(sections.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
      'X-Robots-Tag': 'index, follow',
    },
  });
}
