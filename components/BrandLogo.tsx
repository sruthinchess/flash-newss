import React from 'react';
import Image from 'next/image';
import { PUBLICATION } from '@/lib/site-constants';

interface BrandLogoProps {
  variant?: 'header' | 'drawer' | 'footer';
}

export function BrandLogo({ variant = 'header' }: BrandLogoProps) {
  const iconSize = variant === 'header' ? 40 : variant === 'footer' ? 40 : 32;

  return (
    <span className="group inline-flex items-center gap-3 whitespace-nowrap">
      <Image
        src="/images/flash-newss-icon.svg"
        alt="Flash Newss emblem"
        width={iconSize}
        height={iconSize}
        loading="eager"
        unoptimized
        className={
          variant === 'header'
            ? 'h-9 w-9 shrink-0 rounded-xl shadow-xs transition-transform duration-150 group-hover:scale-105 sm:h-10 sm:w-10'
            : variant === 'footer'
              ? 'h-10 w-10 shrink-0 rounded-xl shadow-xs'
              : 'h-8 w-8 shrink-0 rounded-lg shadow-xs'
        }
      />
      <span className="flex flex-col leading-none">
        <span
          className={
            variant === 'drawer'
              ? 'font-serif text-lg font-bold tracking-tight text-slate-950 dark:text-white'
              : 'font-serif text-xl font-bold tracking-tight text-slate-950 sm:text-2xl dark:text-white'
          }
        >
          Flash <span className="text-[#C8102E] dark:text-[#F87171]">Newss</span>
        </span>
        {variant !== 'drawer' && (
          <span className="mt-1 hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600 sm:inline-flex dark:text-slate-300">
            <span className="inline-block h-0.5 w-3 bg-[#C8102E] dark:bg-[#F87171]" aria-hidden="true" />
            <span>Global Editorial Desk</span>
          </span>
        )}
        {variant === 'drawer' && <span className="sr-only">{PUBLICATION.name}</span>}
      </span>
    </span>
  );
}
