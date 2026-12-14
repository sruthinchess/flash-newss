'use client';

import React from 'react';
import { Check, Plus } from 'lucide-react';
import type { CategorySlug } from '@/lib/types';
import { useReadingList } from './ReadingListProvider';

export function FollowCategoryButton({
  categorySlug,
  categoryName,
}: {
  categorySlug: CategorySlug;
  categoryName: string;
}) {
  const { isCategoryFollowed, toggleFollowCategory } = useReadingList();
  const followed = isCategoryFollowed(categorySlug);

  return (
    <button
      type="button"
      onClick={() => toggleFollowCategory(categorySlug)}
      aria-pressed={followed}
      data-testid={`follow-category-${categorySlug}`}
      className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
        followed
          ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
          : 'border-slate-300 bg-white text-slate-900 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
      }`}
    >
      {followed ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Following {categoryName}</span>
        </>
      ) : (
        <>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Follow {categoryName}</span>
        </>
      )}
    </button>
  );
}
