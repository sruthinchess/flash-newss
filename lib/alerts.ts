import type {
  AlertChannel,
  AlertSeverity,
  AlertSubscription,
  BreakingAlert,
  CategorySlug,
} from './types';

export const ALL_CATEGORIES: CategorySlug[] = [
  'technology',
  'artificial-intelligence',
  'business',
  'world',
  'india',
  'telangana',
  'sports',
  'entertainment',
  'gaming',
  'science',
  'education',
  'health',
  'automotive',
  'finance',
];

export const SEVERITY_RANK: Record<AlertSeverity, number> = {
  standard: 1,
  high: 2,
  critical: 3,
};

export const SEVERITY_META: Record<
  AlertSeverity,
  { label: string; shortLabel: string; description: string }
> = {
  critical: {
    label: 'Breaking Flash Only',
    shortLabel: 'Breaking',
    description: 'Urgent, high-impact global developments only.',
  },
  high: {
    label: 'Major & Breaking',
    shortLabel: 'Major',
    description: 'Significant developing stories plus urgent flashes.',
  },
  standard: {
    label: 'All Verified Alerts',
    shortLabel: 'Update',
    description: 'Complete real-time stream across selected desks.',
  },
};

export function doesAlertMatchSubscription(
  alert: BreakingAlert,
  subscription: AlertSubscription
): boolean {
  if (!subscription.active) return false;
  if (subscription.channels.length === 0) return false;
  if (!subscription.categories.includes(alert.category)) return false;
  return SEVERITY_RANK[alert.severity] >= SEVERITY_RANK[subscription.minSeverity];
}

export function filterAlertsByPreferences(
  alerts: BreakingAlert[],
  categories: CategorySlug[],
  minSeverity: AlertSeverity
): BreakingAlert[] {
  const categorySet = new Set(categories);
  const minRank = SEVERITY_RANK[minSeverity];
  return alerts.filter(
    (alert) =>
      categorySet.has(alert.category) && SEVERITY_RANK[alert.severity] >= minRank
  );
}

export function mergeUniqueAlerts(
  existing: BreakingAlert[],
  incoming: BreakingAlert[]
): BreakingAlert[] {
  const byId = new Map<string, BreakingAlert>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

export interface SubscriptionInput {
  clientId?: string;
  channels: AlertChannel[];
  email?: string;
  categories: CategorySlug[];
  minSeverity: AlertSeverity;
  active?: boolean;
}

export function validateAlertSubscriptionInput(input: SubscriptionInput): {
  valid: boolean;
  error?: string;
} {
  if (!Array.isArray(input.channels) || input.channels.length === 0) {
    return {
      valid: false,
      error: 'Select at least one delivery method (Push notifications or Email).',
    };
  }

  if (input.channels.includes('email')) {
    const trimmed = (input.email ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Enter an email address to receive breaking news email alerts.',
      };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      return {
        valid: false,
        error: 'Enter a valid email address (for example, editor@domain.com).',
      };
    }
  }

  if (!Array.isArray(input.categories) || input.categories.length === 0) {
    return {
      valid: false,
      error: 'Select at least one news category to follow.',
    };
  }

  if (!(input.minSeverity in SEVERITY_RANK)) {
    return {
      valid: false,
      error: 'Select a valid alert severity level.',
    };
  }

  return { valid: true };
}

export interface BroadcastAlertInput {
  title: string;
  summary: string;
  category: CategorySlug;
  severity: AlertSeverity;
  location?: string;
  articleSlug?: string;
}

export function validateBroadcastAlertInput(input: BroadcastAlertInput): {
  valid: boolean;
  error?: string;
} {
  const title = input.title.trim();
  const summary = input.summary.trim();

  if (title.length < 12 || title.length > 160) {
    return {
      valid: false,
      error: 'Alert headline must be between 12 and 160 characters.',
    };
  }

  if (summary.length < 15 || summary.length > 320) {
    return {
      valid: false,
      error: 'Alert summary must be between 15 and 320 characters.',
    };
  }

  if (!ALL_CATEGORIES.includes(input.category)) {
    return {
      valid: false,
      error: 'Select a valid news desk category.',
    };
  }

  if (!(input.severity in SEVERITY_RANK)) {
    return {
      valid: false,
      error: 'Select a valid severity level.',
    };
  }

  return { valid: true };
}
