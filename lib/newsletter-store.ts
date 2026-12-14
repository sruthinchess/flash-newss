import { ALL_CATEGORIES } from './alerts';
import type { CategorySlug } from './types';

export type NewsletterCadence = 'morning' | 'evening' | 'breaking-digest';

export interface NewsletterSubscription {
  email: string;
  cadence: NewsletterCadence;
  categories: CategorySlug[];
  subscribedAt: string;
  updatedAt: string;
}

export interface PollVoteState {
  extraVotes: Record<string, Record<string, number>>;
}

declare global {
  var __FLASH_NEWSS_NEWSLETTER_STORE__:
    | {
        subscribers: Map<string, NewsletterSubscription>;
        pollVotes: Record<string, Record<string, number>>;
      }
    | undefined;
}

function getEngagementState() {
  if (!globalThis.__FLASH_NEWSS_NEWSLETTER_STORE__) {
    globalThis.__FLASH_NEWSS_NEWSLETTER_STORE__ = {
      subscribers: new Map<string, NewsletterSubscription>(),
      pollVotes: {},
    };
  }
  return globalThis.__FLASH_NEWSS_NEWSLETTER_STORE__;
}

export function validateNewsletterInput(input: {
  email?: string;
  cadence?: string;
  categories?: CategorySlug[];
}): { valid: boolean; error?: string; normalizedEmail?: string } {
  const email = (input.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, error: 'Enter a valid email address for your daily briefing.' };
  }
  if (
    input.cadence &&
    !['morning', 'evening', 'breaking-digest'].includes(input.cadence)
  ) {
    return { valid: false, error: 'Unsupported newsletter cadence selection.' };
  }
  if (input.categories) {
    const validSet = new Set(ALL_CATEGORIES);
    for (const cat of input.categories) {
      if (!validSet.has(cat)) {
        return { valid: false, error: `Unknown category desk "${cat}".` };
      }
    }
  }
  return { valid: true, normalizedEmail: email };
}

export const newsletterStore = {
  upsert(input: {
    email: string;
    cadence?: NewsletterCadence;
    categories?: CategorySlug[];
  }): NewsletterSubscription {
    const state = getEngagementState();
    const key = input.email.trim().toLowerCase();
    const existing = state.subscribers.get(key);
    const now = new Date().toISOString();
    const record: NewsletterSubscription = {
      email: key,
      cadence: input.cadence ?? existing?.cadence ?? 'morning',
      categories:
        input.categories && input.categories.length > 0
          ? input.categories
          : (existing?.categories ?? ALL_CATEGORIES.slice(0, 5)),
      subscribedAt: existing?.subscribedAt ?? now,
      updatedAt: now,
    };
    state.subscribers.set(key, record);
    return record;
  },

  remove(email: string): boolean {
    return getEngagementState().subscribers.delete(email.trim().toLowerCase());
  },

  count(): number {
    return getEngagementState().subscribers.size;
  },

  recordPollVote(pollId: string, optionId: string): Record<string, number> {
    const state = getEngagementState();
    if (!state.pollVotes[pollId]) {
      state.pollVotes[pollId] = {};
    }
    state.pollVotes[pollId][optionId] = (state.pollVotes[pollId][optionId] ?? 0) + 1;
    return { ...state.pollVotes[pollId] };
  },

  getPollVotes(pollId: string): Record<string, number> {
    return { ...(getEngagementState().pollVotes[pollId] ?? {}) };
  },
};
