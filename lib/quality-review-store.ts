import fs from 'node:fs';
import path from 'node:path';
import type { Article } from './types';
import type { QualityGateStatus } from './quality-gate';

export interface HumanReviewOverride {
  slug: string;
  decision: QualityGateStatus;
  reviewer: string;
  note: string;
  updatedAt: string;
}

export interface PendingSubmissionItem {
  article: Article;
  submittedAt: string;
  submittedBy: string;
  automatedDecision: QualityGateStatus;
  flagReasons: string[];
  reviewStatus: QualityGateStatus;
  reviewerNote?: string;
}

interface PersistedReviewState {
  overrides: Record<string, HumanReviewOverride>;
  pendingSubmissions: Record<string, PendingSubmissionItem>;
}

const REVIEW_DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'flash-newss-quality-reviews.json')
  : path.join(process.cwd(), '.data', 'quality-reviews.json');

declare global {
  var __flashNewssQualityReviewStore: QualityReviewStore | undefined;
}

class QualityReviewStore {
  private state: PersistedReviewState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedReviewState {
    try {
      if (fs.existsSync(REVIEW_DATA_FILE)) {
        const parsed = JSON.parse(
          fs.readFileSync(REVIEW_DATA_FILE, 'utf-8')
        ) as Partial<PersistedReviewState>;
        return {
          overrides:
            parsed.overrides && typeof parsed.overrides === 'object'
              ? parsed.overrides
              : {},
          pendingSubmissions:
            parsed.pendingSubmissions &&
            typeof parsed.pendingSubmissions === 'object'
              ? parsed.pendingSubmissions
              : {},
        };
      }
    } catch {
      // Clean empty fallback
    }
    return {
      overrides: {},
      pendingSubmissions: {},
    };
  }

  private persistState() {
    try {
      const dir = path.dirname(REVIEW_DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmp = `${REVIEW_DATA_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf-8');
      fs.renameSync(tmp, REVIEW_DATA_FILE);
    } catch {
      // Keep in-memory fallback in read-only runtimes
    }
  }

  getOverride(slug: string): HumanReviewOverride | null {
    this.state = this.loadState();
    return this.state.overrides[slug] ?? null;
  }

  getAllOverrides(): Record<string, HumanReviewOverride> {
    this.state = this.loadState();
    return { ...this.state.overrides };
  }

  setOverride(input: {
    slug: string;
    decision: QualityGateStatus;
    reviewer: string;
    note: string;
  }): HumanReviewOverride {
    this.state = this.loadState();
    const record: HumanReviewOverride = {
      slug: input.slug,
      decision: input.decision,
      reviewer: input.reviewer.trim() || 'Managing Editor',
      note: input.note.trim() || 'Reviewed in Quality Gate editorial workflow.',
      updatedAt: new Date().toISOString(),
    };
    this.state.overrides[input.slug] = record;
    this.persistState();
    return record;
  }

  queueDraftForHumanReview(item: PendingSubmissionItem): PendingSubmissionItem {
    this.state = this.loadState();
    this.state.pendingSubmissions[item.article.slug] = item;
    this.persistState();
    return item;
  }

  getPendingSubmissions(): PendingSubmissionItem[] {
    this.state = this.loadState();
    return Object.values(this.state.pendingSubmissions).sort(
      (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt)
    );
  }

  getPendingSubmission(slug: string): PendingSubmissionItem | null {
    this.state = this.loadState();
    return this.state.pendingSubmissions[slug] ?? null;
  }

  resolvePendingSubmission(
    slug: string,
    decision: QualityGateStatus,
    reviewer: string,
    note: string
  ): PendingSubmissionItem | null {
    this.state = this.loadState();
    const item = this.state.pendingSubmissions[slug];
    if (!item) return null;
    item.reviewStatus = decision;
    item.reviewerNote = note;
    this.state.overrides[slug] = {
      slug,
      decision,
      reviewer,
      note,
      updatedAt: new Date().toISOString(),
    };
    if (decision === 'approved') {
      delete this.state.pendingSubmissions[slug];
    }
    this.persistState();
    return item;
  }
}

export function getQualityReviewStore(): QualityReviewStore {
  if (!globalThis.__flashNewssQualityReviewStore) {
    globalThis.__flashNewssQualityReviewStore = new QualityReviewStore();
  }
  return globalThis.__flashNewssQualityReviewStore;
}
