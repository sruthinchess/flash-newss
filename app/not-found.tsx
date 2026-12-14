import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[720px] px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-xs uppercase tracking-widest text-[#B91C1C]">
        Archive Notice · 404
      </p>
      <h1 className="mt-3 text-4xl font-bold text-slate-950 dark:text-white">
        The requested dispatch could not be found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-[#525252]">
        The article or section link may have been moved or does not exist in our current index.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#111111] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B91C1C]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Return to Front Page</span>
      </Link>
    </div>
  );
}
