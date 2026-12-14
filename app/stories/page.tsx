import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getAllArticles } from '@/lib/article-store';
import { getCategoryBySlug } from '@/lib/news-data';
import { buildHubMetadata, getSiteUrl } from '@/lib/discover';
import {
  VerticalStoriesViewer,
  type VerticalStoryItem,
} from '@/components/VerticalStoriesViewer';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const lead = getAllArticles()[0];
  return buildHubMetadata({
    title: 'Vertical News Stories — Quick Visual Briefings',
    description:
      'Swipe through Flash Newss vertical visual news stories covering India, cricket, markets, AI, cinema, and global technology in concise 9:16 cards.',
    canonicalPath: '/stories',
    imageUrl: lead?.image.url,
    imageAlt: lead?.image.alt,
    imageWidth: lead?.image.width,
    imageHeight: lead?.image.height,
    keywords: ['vertical news stories', 'visual news briefings', 'Flash Newss stories'],
  });
}

export default async function VerticalStoriesPage({
  searchParams,
}: {
  searchParams?: Promise<{ start?: string }>;
}) {
  const resolved = searchParams ? await searchParams : {};
  const siteUrl = getSiteUrl();
  const articles = getAllArticles().slice(0, 14);

  const stories: VerticalStoryItem[] = articles.map((article) => ({
    slug: article.slug,
    title: article.title,
    deck: article.deck,
    category: article.category,
    categoryName: getCategoryBySlug(article.category)?.name ?? article.category,
    location: article.location,
    datePublished: article.datePublished,
    readTimeMinutes: article.readTimeMinutes,
    imageUrl: article.image.url,
    imageAlt: article.image.alt,
    takeaways: article.keyTakeaways,
  }));

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
      >
        <Link href="/" className="hover:text-slate-950 dark:hover:text-white">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-semibold text-slate-900 dark:text-white">
          Vertical News Stories
        </span>
      </nav>

      <VerticalStoriesViewer
        stories={stories}
        initialStartSlug={resolved.start}
        siteUrl={siteUrl}
      />
    </main>
  );
}
