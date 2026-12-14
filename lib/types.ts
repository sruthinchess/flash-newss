export type CategorySlug =
  | 'technology'
  | 'artificial-intelligence'
  | 'business'
  | 'world'
  | 'india'
  | 'telangana'
  | 'sports'
  | 'entertainment'
  | 'gaming'
  | 'science'
  | 'education'
  | 'health'
  | 'automotive'
  | 'finance';

export type SubcategorySlug =
  | 'cybersecurity-cryptography'
  | 'clean-mobility'
  | 'ai-silicon'
  | 'frontier-models'
  | 'central-banks-reserves'
  | 'capital-markets'
  | 'maritime-trade'
  | 'global-infrastructure'
  | 'energy-climate'
  | 'national-infrastructure'
  | 'digital-india'
  | 'hyderabad-tech'
  | 'regional-development'
  | 'cricket-international'
  | 'athletics-leagues'
  | 'cinema-streaming'
  | 'culture-media'
  | 'game-development'
  | 'esports-hardware'
  | 'spaceflight-astronomy'
  | 'biotech-medicine'
  | 'competitive-exams'
  | 'admissions-careers'
  | 'public-health'
  | 'clinical-biopharma'
  | 'electric-vehicles'
  | 'two-wheelers-suvs'
  | 'markets-banking'
  | 'bullion-crypto';

export type AlertSeverity = 'critical' | 'high' | 'standard';

export type AlertChannel = 'push' | 'email';

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  description: string;
  deskLocation: string;
}

export interface SubcategoryInfo {
  slug: SubcategorySlug;
  parent: CategorySlug;
  name: string;
  description: string;
}

export interface VideoRendition {
  src: string;
  type: 'application/vnd.apple.mpegurl' | 'video/webm' | 'video/mp4';
  width: number;
  height: number;
  bitrateKbps: number;
  label: string;
}

export interface ArticleVideoBriefing {
  title: string;
  description: string;
  posterUrl: string;
  durationIso: string;
  uploadDate: string;
  hlsUrl?: string;
  renditions: VideoRendition[];
}

export interface Author {
  slug: string;
  name: string;
  role: string;
  beat: string;
  location: string;
  email: string;
  bio: string;
  credentials: string[];
  experienceYears: number;
  initials: string;
}

export interface ArticleImage {
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  credit: string;
}

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
}

export interface ArticleDataRow {
  label: string;
  metric: string;
  change: string;
  context: string;
}

export interface ArticleDataTable {
  title: string;
  sourceNote: string;
  headers: [string, string, string, string];
  rows: ArticleDataRow[];
}

export interface ArticleCitation {
  id: number;
  source: string;
  detail: string;
}

export interface ArticleFaq {
  question: string;
  answer: string;
}

export interface Article {
  slug: string;
  title: string;
  deck: string;
  category: CategorySlug;
  subcategory?: SubcategorySlug;
  authorSlug: string;
  location: string;
  datePublished: string; // ISO-8601
  dateModified: string; // ISO-8601
  readTimeMinutes: number;
  featuredTier: 'lead' | 'secondary' | 'dispatch';
  severity?: AlertSeverity;
  trendingRank?: number;
  trendingTopic?: string;
  image: ArticleImage;
  videoBriefing?: ArticleVideoBriefing;
  keyTakeaways: string[];
  pullQuote: {
    text: string;
    attribution: string;
  };
  sections: ArticleSection[];
  dataTable?: ArticleDataTable;
  faqs: ArticleFaq[];
  citations: ArticleCitation[];
  tags: string[];
  verificationStatus?: 'confirmed' | 'leak' | 'prediction' | 'rumor';
  answerSummary?: string;
  corrections?: {
    date: string;
    note: string;
  }[];
}

export interface AuthorSummary {
  slug: string;
  name: string;
}

export interface ArticleCardSummary {
  slug: string;
  title: string;
  deck: string;
  category: CategorySlug;
  subcategory?: SubcategorySlug;
  authorSlug: string;
  location: string;
  datePublished: string;
  readTimeMinutes: number;
  trendingRank?: number;
  trendingTopic?: string;
  image: {
    url: string;
    alt: string;
  };
  tags: string[];
}

export interface BreakingAlert {
  id: string;
  title: string;
  summary: string;
  category: CategorySlug;
  severity: AlertSeverity;
  location: string;
  articleSlug?: string;
  publishedAt: string;
  sourceDesk: string;
}

export interface AlertSubscription {
  clientId: string;
  channels: AlertChannel[];
  email?: string;
  categories: CategorySlug[];
  minSeverity: AlertSeverity;
  active: boolean;
  updatedAt: string;
}

export interface AlertDeliveryReceipt {
  id: string;
  alertId: string;
  channel: AlertChannel;
  target: string;
  status: 'dispatched' | 'queued';
  timestamp: string;
}

export interface DiscoverAuditCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
  requirement: string;
}

export interface DiscoverAuditResult {
  passedCount: number;
  totalCount: number;
  isDiscoverReady: boolean;
  wordCount: number;
  checks: DiscoverAuditCheck[];
}
