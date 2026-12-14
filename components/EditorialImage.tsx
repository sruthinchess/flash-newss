'use client';

import { useState } from 'react';
import Image from 'next/image';

interface EditorialImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes: string;
  className?: string;
  aspectClass?: string;
  quality?: number;
}

export function EditorialImage({
  src,
  alt,
  priority = false,
  sizes,
  className = '',
  aspectClass = 'aspect-[16/9]',
  quality,
}: EditorialImageProps) {
  const effectiveQuality = quality ?? 72;
  const isLocalCanonicalAsset = src.startsWith('/images/');
  const [useDirectAsset, setUseDirectAsset] = useState(isLocalCanonicalAsset);

  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800 ${aspectClass}`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized={isLocalCanonicalAsset || useDirectAsset}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        sizes={sizes}
        quality={effectiveQuality}
        referrerPolicy="no-referrer"
        onError={() => {
          if (!useDirectAsset) {
            setUseDirectAsset(true);
          }
        }}
        className={`object-cover object-center ${className}`}
      />
    </div>
  );
}
