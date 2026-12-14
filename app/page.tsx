import Link from 'next/link';
import { ArrowRight, Clock, Flame, Rss, Sparkles } from 'lucide-react';
import { AUTHORS, CATEGORIES, getAuthorBySlug, getCategoryBySlug } from '@/lib/news-data';
import {
  getAllArticles,
  getAllLiveTags,
  getLiveLeadArticle,
} from '@/lib/article-store';
import { getAlertStore } from '@/lib/alert-store';
import { resolveArticleSubcategory } from '@/lib/taxonomy';
import {
  buildItemListJsonLd,
  formatEditorialDate,
  getSiteUrl,
  toArticleCardSummary,
} from '@/lib/discover';
import { EditorialImage } from '@/components/EditorialImage';
import { ArticleCardShareButton } from '@/components/ArticleActions';
import { BreakingWireBar } from '@/components/BreakingWireBar';
import { DispatchesFeed } from '@/components/DispatchesFeed';
import { NewsSidebar } from '@/components/NewsSidebar';
import { AdSenseUnit } from '@/components/AdSenseUnit';
import { DiscoverFollowCard } from '@/components/DiscoverFollowCard';
import { VerticalStoriesStrip } from '@/components/VerticalStoriesStrip';
import { DailyPollsQuizzes } from '@/components/DailyPollsQuizzes';
import type { VerticalStoryItem } from '@/components/VerticalStoriesViewer';

export const revalidate = 900;

export default function HomePage() {
  const siteUrl = getSiteUrl();
  const allArticles = getAllArticles();
  const lead = getLiveLeadArticle();
  const leadAuthor = getAuthorBySlug(lead.authorSlug);
  const leadCategory = getCategoryBySlug(lead.category);
  const leadSubcategory = resolveArticleSubcategory(lead);

  // Pick 3 distinct trending stories alongside the main hero story
  const sideTrending = allArticles
    .filter((a) => a.slug !== lead.slug)
    .slice(0, 3);

  const heroSlugs = new Set([lead.slug, ...sideTrending.map((s) => s.slug)]);
  const latestPool = allArticles.filter((a) => !heroSlugs.has(a.slug));
  const initialLatestSummaries = latestPool.slice(0, 6).map(toArticleCardSummary);
  const authorSummaries = AUTHORS.map(({ slug, name }) => ({ slug, name }));

  // Sidebar data (slim payloads)
  const mostRead = allArticles.slice(0, 5).map((a) => ({
    slug: a.slug,
    title: a.title,
    category: a.category,
    trendingTopic: a.trendingTopic,
    readTimeMinutes: a.readTimeMinutes,
  }));
  const trendingTags = getAllLiveTags().slice(0, 14);
  const categoryCounts = CATEGORIES.map((cat) => ({
    ...cat,
    count: allArticles.filter((a) => a.category === cat.slug).length,
  })).sort((a, b) => b.count - a.count);

  // Curated cross-desk Google Discover showcase (1 fresh 16:9 story per major desk)
  const discoverDeskOrder = [
    'finance',
    'education',
    'health',
    'automotive',
    'gaming',
    'sports',
  ] as const;
  const discoverPicks = discoverDeskOrder
    .map((desk) =>
      allArticles.find((a) => a.category === desk && a.slug !== lead.slug)
    )
    .filter((a): a is (typeof allArticles)[number] => Boolean(a));

  const recentDirectorySlice = allArticles.slice(0, 12);
  const verticalStories: VerticalStoryItem[] = allArticles.slice(0, 8).map((item) => {
    const cat = getCategoryBySlug(item.category);
    return {
      slug: item.slug,
      title: item.title,
      deck: item.deck,
      category: item.category,
      categoryName: cat?.name ?? item.category,
      location: item.location,
      readTimeMinutes: item.readTimeMinutes,
      datePublished: item.datePublished,
      imageUrl: item.image.url,
      imageAlt: item.image.alt,
      takeaways: item.keyTakeaways.slice(0, 3),
    };
  });
  const initialAlerts = getAlertStore().getAlerts().slice(0, 6);
  const itemListSchema = buildItemListJsonLd(
    recentDirectorySlice,
    siteUrl,
    'Flash Newss Top & Trending Verified Reports'
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      {/* Live Breaking News Ticker */}
      <BreakingWireBar initialAlerts={initialAlerts} />

      <main id="main-content" className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8 lg:px-8">
        {/* 1. HERO SECTION: Large Featured Breaking Story + 3 Trending Stories Alongside */}
        <section aria-label="Featured breaking news" className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
          {/* Primary Lead Story (8 columns on desktop) */}
          <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md lg:col-span-8 dark:border-slate-800 dark:bg-[#111827]">
            <Link
              href={`/article/${lead.slug}`}
              tabIndex={-1}
              className="relative block overflow-hidden"
            >
              <EditorialImage
                src={lead.image.url}
                alt={lead.image.alt}
                priority
                quality={82}
                sizes="(max-width: 640px) calc(100vw - 28px), (max-width: 1024px) calc(100vw - 48px), 740px"
                className="transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </Link>

            <div className="flex flex-1 flex-col p-4 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Link
                  href={`/category/${lead.category}`}
                  className="inline-flex min-h-[26px] items-center rounded-md bg-[#B91C1C] px-2.5 py-1 font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#991B1B]"
                >
                  {leadCategory?.name ?? lead.category}
                </Link>
                <Link
                  href={`/category/${lead.category}/${leadSubcategory.slug}`}
                  className="inline-flex min-h-[26px] items-center py-1 font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {leadSubcategory.name}
                </Link>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                  ·
                </span>
                <time
                  dateTime={lead.datePublished}
                  className="text-slate-600 dark:text-slate-300"
                >
                  {formatEditorialDate(lead.datePublished)}
                </time>
              </div>

              <h1 className="mt-2.5 text-[22px] font-extrabold leading-[1.2] tracking-tight text-slate-950 transition-colors group-hover:text-[#B91C1C] sm:mt-3 sm:text-3xl lg:text-4xl dark:text-white dark:group-hover:text-[#F87171]">
                <Link href={`/article/${lead.slug}`} className="block py-0.5">
                  {lead.title}
                </Link>
              </h1>

              <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-700 sm:mt-3 sm:line-clamp-none sm:text-base dark:text-slate-300">
                {lead.deck}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 sm:mt-6 sm:gap-4 sm:pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {leadAuthor?.name ?? 'Flash Newss Desk'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{lead.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {lead.readTimeMinutes} min read
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <ArticleCardShareButton
                    slug={lead.slug}
                    title={lead.title}
                  />
                  <Link
                    href={`/article/${lead.slug}`}
                    aria-label={`Read full report: ${lead.title}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950 dark:hover:bg-[#B91C1C] dark:hover:text-white"
                  >
                    <span>Read Full Report</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </article>

          {/* 3 Smaller Trending Stories Alongside on Desktop (4 columns) */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white">
                <Flame className="h-4 w-4 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                <span>Top Stories Now</span>
              </h2>
              <Link
                href="/archive"
                className="inline-flex min-h-[28px] items-center px-1 py-1 text-xs font-semibold text-[#B91C1C] hover:underline dark:text-[#F87171]"
              >
                All Stories
              </Link>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4">
              {sideTrending.map((story, idx) => {
                const storyCat = getCategoryBySlug(story.category);
                return (
                  <article
                    key={story.slug}
                    className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition-shadow hover:border-slate-300 hover:shadow-md sm:flex-row sm:items-center sm:gap-4 lg:flex-row dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700"
                  >
                    <Link
                      href={`/article/${story.slug}`}
                      tabIndex={-1}
                      className="block w-full shrink-0 overflow-hidden rounded-xl sm:w-32 lg:w-28"
                    >
                      <EditorialImage
                        src={story.image.url}
                        alt={story.image.alt}
                        priority={idx < 2}
                        quality={70}
                        sizes="(max-width: 640px) 88vw, 128px"
                        aspectClass="aspect-[16/10]"
                        className="transition-transform duration-300 group-hover:scale-105"
                      />
                    </Link>

                    <div className="mt-3 min-w-0 flex-1 sm:mt-0">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                        <Link
                          href={`/category/${story.category}`}
                          className="inline-flex min-h-[26px] items-center py-1 text-[#B91C1C] hover:underline dark:text-[#F87171]"
                        >
                          {storyCat?.name ?? story.category}
                        </Link>
                        <span className="text-slate-400 dark:text-slate-600">·</span>
                        <span className="font-medium normal-case text-slate-600 dark:text-slate-300">
                          {story.readTimeMinutes}m read
                        </span>
                      </div>

                      <h3 className="mt-1 line-clamp-3 font-serif text-base font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                        <Link href={`/article/${story.slug}`} className="block py-0.5">
                          {story.title}
                        </Link>
                      </h3>

                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                        {formatEditorialDate(story.datePublished)} · {story.location}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 1B. VERTICAL NEWS STORIES (Swipe-Style 9:16 Visual Briefings) */}
        <VerticalStoriesStrip stories={verticalStories} />

        {/* 2. LATEST NEWS (3-Col Grid + Load More) & EDITORIAL SIDEBAR */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 xl:col-span-9">
            <DispatchesFeed
              articles={initialLatestSummaries}
              totalCount={latestPool.length}
              excludeSlugs={Array.from(heroSlugs)}
              authors={authorSummaries}
              categories={CATEGORIES}
              pageSize={6}
            />
          </div>

          <div className="lg:col-span-4 xl:col-span-3">
            <NewsSidebar
              mostRead={mostRead}
              trendingTags={trendingTags}
              categories={categoryCounts}
            />
          </div>
        </div>

        {/* 2B. DAILY POLLS & NEWS QUIZ */}
        <DailyPollsQuizzes />

        {/* Below-the-fold responsive AdSense slot (renders when manual slot env var is set) */}
        <AdSenseUnit variant="display" />

        {/* 3B. DISCOVER PICKS ACROSS DESKS (High-Res 16:9 Interest Cards + Follow Feeds) */}
        <section
          id="discover-picks"
          aria-labelledby="discover-picks-heading"
          className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editors&apos; Picks</span>
              </span>
              <h2
                id="discover-picks-heading"
                className="mt-1 font-serif text-2xl font-bold tracking-tight text-slate-950 dark:text-white"
              >
                Explore More Across Every Desk
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <a
                href="/feed.xml"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <Rss className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
                <span>Follow RSS Feed</span>
              </a>
              <Link
                href="/topics"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <span>Browse Topics</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {discoverPicks.map((item) => {
              const cat = getCategoryBySlug(item.category);
              return (
                <article
                  key={item.slug}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 transition-shadow hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-[#0F1522] dark:hover:border-slate-700"
                >
                  <Link
                    href={`/article/${item.slug}`}
                    tabIndex={-1}
                    className="block overflow-hidden"
                  >
                    <EditorialImage
                      src={item.image.url}
                      alt={item.image.alt}
                      quality={72}
                      sizes="(max-width: 640px) 88vw, (max-width: 1024px) 46vw, 360px"
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider">
                      <Link
                        href={`/category/${item.category}`}
                        className="inline-flex min-h-[26px] items-center py-1 text-[#B91C1C] hover:underline dark:text-[#F87171]"
                      >
                        {cat?.name ?? item.category}
                      </Link>
                      <span className="font-medium normal-case text-slate-600 dark:text-slate-300">
                        {item.readTimeMinutes} min read
                      </span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 font-serif text-base font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#B91C1C] dark:text-white dark:group-hover:text-[#F87171]">
                      <Link href={`/article/${item.slug}`} className="block py-0.5">
                        {item.title}
                      </Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.deck}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3 text-[11px] text-slate-600 dark:text-slate-300">
                      <time dateTime={item.datePublished}>
                        {formatEditorialDate(item.datePublished)}
                      </time>
                      <Link
                        href={`/category/${item.category}`}
                        className="inline-flex min-h-[28px] items-center py-1 font-semibold text-slate-800 hover:text-[#B91C1C] dark:text-slate-200 dark:hover:text-[#F87171]"
                      >
                        More {cat?.name ?? item.category} →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <DiscoverFollowCard compact articleCount={allArticles.length} />
        </section>

        {/* 4. RECENT INDEXED ARTICLE DIRECTORY (Capped on Home for 100 Performance, Full Unlimited Index on /archive) */}
        <section
          id="complete-index"
          aria-labelledby="complete-index-heading"
          className="mt-14 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-7 dark:border-slate-800 dark:bg-[#0F1522]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#B91C1C] dark:text-[#F87171]">
                Latest Wire Dispatches
              </span>
              <h2
                id="complete-index-heading"
                className="mt-1 font-serif text-xl font-bold text-slate-950 sm:text-2xl dark:text-white"
              >
                Recent Stories Across All Desks
              </h2>
            </div>
            <Link
              href="/archive"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <span>Browse Full Archive</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentDirectorySlice.map((article, idx) => {
              const cat = getCategoryBySlug(article.category);
              return (
                <li
                  key={article.slug}
                  className="flex items-start gap-2.5 border-b border-slate-200/60 pb-3 text-xs last:border-b-0 dark:border-slate-800/70"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] dark:text-[#F87171]">
                      {cat?.name ?? article.category}
                      {article.trendingTopic ? ` · ${article.trendingTopic}` : ''}
                    </span>
                    <Link
                      href={`/article/${article.slug}`}
                      className="mt-0.5 line-clamp-2 inline-flex min-h-[28px] items-center py-1 text-sm font-bold leading-snug text-slate-900 hover:text-[#B91C1C] hover:underline dark:text-slate-100 dark:hover:text-[#F87171]"
                    >
                      {article.title}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </>
  );
}
