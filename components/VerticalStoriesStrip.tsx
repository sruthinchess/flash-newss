import Link from 'next/link';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { EditorialImage } from './EditorialImage';
import type { VerticalStoryItem } from './VerticalStoriesViewer';

export function VerticalStoriesStrip({ stories }: { stories: VerticalStoryItem[] }) {
  return (
    <section
      aria-labelledby="vertical-stories-strip-heading"
      className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 dark:border-slate-800 dark:bg-[#0F1522]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#B91C1C] dark:text-[#F87171]">
            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vertical News Stories</span>
          </span>
          <h2
            id="vertical-stories-strip-heading"
            className="mt-1 font-serif text-xl font-bold text-slate-950 sm:text-2xl dark:text-white"
          >
            Swipe-Style Visual Briefings
          </h2>
        </div>

        <Link
          href="/stories"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] dark:bg-white dark:text-slate-950"
        >
          <span>Open Vertical Stories</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-2">
        {stories.map((story) => (
          <Link
            key={story.slug}
            href={`/stories?start=${encodeURIComponent(story.slug)}`}
            className="group relative aspect-[9/16] w-44 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 text-white shadow-xs transition-transform duration-200 hover:-translate-y-0.5 sm:w-48 dark:border-slate-700"
          >
            <div className="absolute inset-0">
              <EditorialImage
                src={story.imageUrl}
                alt={story.imageAlt}
                aspectClass="h-full w-full"
                sizes="192px"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-3.5">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-red-300">
                {story.categoryName}
              </span>
              <p className="mt-1 line-clamp-3 font-serif text-sm font-bold leading-snug text-white">
                {story.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
