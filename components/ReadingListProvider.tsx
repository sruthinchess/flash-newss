'use client';

import React, { createContext, useCallback, useContext, useSyncExternalStore } from 'react';
import {
  recordReadingHistoryEntry,
  type ReadingHistoryEntry,
} from '@/lib/personalization';
import type { CategorySlug } from '@/lib/types';

const SAVED_KEY = 'meridian_saved_articles_v1';
const FOLLOWED_KEY = 'flash_newss_followed_categories_v1';
const HISTORY_KEY = 'flash_newss_reading_history_v1';

const EMPTY_SLUGS: string[] = [];
const EMPTY_CATS: CategorySlug[] = [];
const EMPTY_HISTORY: ReadingHistoryEntry[] = [];

const listeners = new Set<() => void>();

let cachedSavedRaw: string | null = null;
let cachedSavedParsed: string[] = EMPTY_SLUGS;

let cachedFollowedRaw: string | null = null;
let cachedFollowedParsed: CategorySlug[] = EMPTY_CATS;

let cachedHistoryRaw: string | null = null;
let cachedHistoryParsed: ReadingHistoryEntry[] = EMPTY_HISTORY;

function notifyAll() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === SAVED_KEY ||
      event.key === FOLLOWED_KEY ||
      event.key === HISTORY_KEY
    ) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getSavedSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (raw === cachedSavedRaw) return cachedSavedParsed;
    cachedSavedRaw = raw;
    if (!raw) {
      cachedSavedParsed = EMPTY_SLUGS;
      return cachedSavedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedSavedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : EMPTY_SLUGS;
    return cachedSavedParsed;
  } catch {
    return EMPTY_SLUGS;
  }
}

function getFollowedSnapshot(): CategorySlug[] {
  try {
    const raw = window.localStorage.getItem(FOLLOWED_KEY);
    if (raw === cachedFollowedRaw) return cachedFollowedParsed;
    cachedFollowedRaw = raw;
    if (!raw) {
      cachedFollowedParsed = EMPTY_CATS;
      return cachedFollowedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedFollowedParsed = Array.isArray(parsed)
      ? (parsed.filter((item): item is CategorySlug => typeof item === 'string'))
      : EMPTY_CATS;
    return cachedFollowedParsed;
  } catch {
    return EMPTY_CATS;
  }
}

function getHistorySnapshot(): ReadingHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (raw === cachedHistoryRaw) return cachedHistoryParsed;
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryParsed = EMPTY_HISTORY;
      return cachedHistoryParsed;
    }
    const parsed = JSON.parse(raw);
    cachedHistoryParsed = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is ReadingHistoryEntry =>
            Boolean(
              item &&
                typeof item.slug === 'string' &&
                typeof item.title === 'string' &&
                typeof item.category === 'string'
            )
        )
      : EMPTY_HISTORY;
    return cachedHistoryParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

const getSavedServer = () => EMPTY_SLUGS;
const getFollowedServer = () => EMPTY_CATS;
const getHistoryServer = () => EMPTY_HISTORY;

interface ReadingListContextValue {
  savedSlugs: string[];
  isSaved: (slug: string) => boolean;
  toggleSaved: (slug: string) => void;
  followedCategories: CategorySlug[];
  isCategoryFollowed: (category: CategorySlug) => boolean;
  toggleFollowCategory: (category: CategorySlug) => void;
  readingHistory: ReadingHistoryEntry[];
  recordRead: (entry: Omit<ReadingHistoryEntry, 'readAt'> & { readAt?: string }) => void;
  removeHistoryItem: (slug: string) => void;
  clearHistory: () => void;
}

const ReadingListContext = createContext<ReadingListContextValue>({
  savedSlugs: EMPTY_SLUGS,
  isSaved: () => false,
  toggleSaved: () => {},
  followedCategories: EMPTY_CATS,
  isCategoryFollowed: () => false,
  toggleFollowCategory: () => {},
  readingHistory: EMPTY_HISTORY,
  recordRead: () => {},
  removeHistoryItem: () => {},
  clearHistory: () => {},
});

export function ReadingListProvider({ children }: { children: React.ReactNode }) {
  const savedSlugs = useSyncExternalStore(subscribe, getSavedSnapshot, getSavedServer);
  const followedCategories = useSyncExternalStore(
    subscribe,
    getFollowedSnapshot,
    getFollowedServer
  );
  const readingHistory = useSyncExternalStore(
    subscribe,
    getHistorySnapshot,
    getHistoryServer
  );

  const toggleSaved = useCallback((slug: string) => {
    const current = getSavedSnapshot();
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [slug, ...current];
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(SAVED_KEY, serialized);
      cachedSavedRaw = serialized;
      cachedSavedParsed = next;
    } catch {
      cachedSavedParsed = next;
    }
    notifyAll();
  }, []);

  const isSaved = useCallback(
    (slug: string) => savedSlugs.includes(slug),
    [savedSlugs]
  );

  const toggleFollowCategory = useCallback((category: CategorySlug) => {
    const current = getFollowedSnapshot();
    const next = current.includes(category)
      ? current.filter((item) => item !== category)
      : [category, ...current];
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(FOLLOWED_KEY, serialized);
      cachedFollowedRaw = serialized;
      cachedFollowedParsed = next;
    } catch {
      cachedFollowedParsed = next;
    }
    notifyAll();
  }, []);

  const isCategoryFollowed = useCallback(
    (category: CategorySlug) => followedCategories.includes(category),
    [followedCategories]
  );

  const recordRead = useCallback(
    (entry: Omit<ReadingHistoryEntry, 'readAt'> & { readAt?: string }) => {
      const current = getHistorySnapshot();
      const next = recordReadingHistoryEntry(current, {
        ...entry,
        readAt: entry.readAt ?? new Date().toISOString(),
      });
      try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(HISTORY_KEY, serialized);
        cachedHistoryRaw = serialized;
        cachedHistoryParsed = next;
      } catch {
        cachedHistoryParsed = next;
      }
      notifyAll();
    },
    []
  );

  const removeHistoryItem = useCallback((slug: string) => {
    const current = getHistorySnapshot();
    const next = current.filter((item) => item.slug !== slug);
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(HISTORY_KEY, serialized);
      cachedHistoryRaw = serialized;
      cachedHistoryParsed = next;
    } catch {
      cachedHistoryParsed = next;
    }
    notifyAll();
  }, []);

  const clearHistory = useCallback(() => {
    try {
      window.localStorage.removeItem(HISTORY_KEY);
      cachedHistoryRaw = null;
      cachedHistoryParsed = EMPTY_HISTORY;
    } catch {
      cachedHistoryParsed = EMPTY_HISTORY;
    }
    notifyAll();
  }, []);

  return (
    <ReadingListContext.Provider
      value={{
        savedSlugs,
        isSaved,
        toggleSaved,
        followedCategories,
        isCategoryFollowed,
        toggleFollowCategory,
        readingHistory,
        recordRead,
        removeHistoryItem,
        clearHistory,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  return useContext(ReadingListContext);
}
