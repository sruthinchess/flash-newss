import fs from 'node:fs';
import path from 'node:path';

export interface CrawlerPolicyConfig {
  allowAiSearchCrawlers: boolean;
  allowAiTrainingCrawlers: boolean;
  updatedAt: string;
  updatedBy: 'env-default' | 'editorial-studio';
}

export const AI_SEARCH_CRAWLERS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Perplexity-User',
  'Claude-SearchBot',
  'DuckAssistBot',
] as const;

export const AI_TRAINING_CRAWLERS = [
  'GPTBot',
  'Google-Extended',
  'ClaudeBot',
  'Applebot-Extended',
  'CCBot',
  'Bytespider',
  'meta-externalagent',
  'Amazonbot',
] as const;

const POLICY_FILE = process.env.VERCEL
  ? path.join('/tmp', 'flash-newss-crawler-policy.json')
  : path.join(process.cwd(), '.data', 'crawler-policy.json');

function getDefaultFromEnv(): CrawlerPolicyConfig {
  const rawTraining = (process.env.ALLOW_AI_TRAINING_CRAWLERS ?? 'true')
    .trim()
    .toLowerCase();
  const allowAiTrainingCrawlers = rawTraining !== 'false' && rawTraining !== '0';

  return {
    allowAiSearchCrawlers: true,
    allowAiTrainingCrawlers,
    updatedAt: new Date().toISOString(),
    updatedBy: 'env-default',
  };
}

declare global {
  var __flashNewssCrawlerPolicy: CrawlerPolicyConfig | undefined;
}

export function getCrawlerPolicy(): CrawlerPolicyConfig {
  try {
    if (fs.existsSync(POLICY_FILE)) {
      const parsed = JSON.parse(
        fs.readFileSync(POLICY_FILE, 'utf-8')
      ) as Partial<CrawlerPolicyConfig>;
      if (
        typeof parsed.allowAiSearchCrawlers === 'boolean' &&
        typeof parsed.allowAiTrainingCrawlers === 'boolean'
      ) {
        const config: CrawlerPolicyConfig = {
          allowAiSearchCrawlers: parsed.allowAiSearchCrawlers,
          allowAiTrainingCrawlers: parsed.allowAiTrainingCrawlers,
          updatedAt:
            typeof parsed.updatedAt === 'string'
              ? parsed.updatedAt
              : new Date().toISOString(),
          updatedBy:
            parsed.updatedBy === 'editorial-studio'
              ? 'editorial-studio'
              : 'env-default',
        };
        globalThis.__flashNewssCrawlerPolicy = config;
        return config;
      }
    }
  } catch {
    // Fallback cleanly to memory or env default
  }

  if (globalThis.__flashNewssCrawlerPolicy) {
    return globalThis.__flashNewssCrawlerPolicy;
  }

  const fallback = getDefaultFromEnv();
  globalThis.__flashNewssCrawlerPolicy = fallback;
  return fallback;
}

export function updateCrawlerPolicy(patch: {
  allowAiSearchCrawlers?: boolean;
  allowAiTrainingCrawlers?: boolean;
}): CrawlerPolicyConfig {
  const current = getCrawlerPolicy();
  const next: CrawlerPolicyConfig = {
    allowAiSearchCrawlers:
      typeof patch.allowAiSearchCrawlers === 'boolean'
        ? patch.allowAiSearchCrawlers
        : current.allowAiSearchCrawlers,
    allowAiTrainingCrawlers:
      typeof patch.allowAiTrainingCrawlers === 'boolean'
        ? patch.allowAiTrainingCrawlers
        : current.allowAiTrainingCrawlers,
    updatedAt: new Date().toISOString(),
    updatedBy: 'editorial-studio',
  };

  globalThis.__flashNewssCrawlerPolicy = next;
  try {
    const dir = path.dirname(POLICY_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(POLICY_FILE, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // In-memory state remains active in read-only runtimes
  }
  return next;
}
