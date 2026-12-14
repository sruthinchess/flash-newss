import type {
  Article,
  CategorySlug,
  SubcategoryInfo,
  SubcategorySlug,
  VideoRendition,
} from './types';

export const SUBCATEGORIES: SubcategoryInfo[] = [
  {
    slug: 'cybersecurity-cryptography',
    parent: 'technology',
    name: 'Cybersecurity & Cryptography',
    description:
      'Post-quantum encryption standards, banking security backbones, and resilient network defense.',
  },
  {
    slug: 'clean-mobility',
    parent: 'technology',
    name: 'Clean Mobility & Hardware',
    description:
      'Megawatt electric charging corridors, battery architecture, and next-generation consumer systems.',
  },
  {
    slug: 'ai-silicon',
    parent: 'artificial-intelligence',
    name: 'AI Hardware & Silicon',
    description:
      'Desktop AI workstations, photonic chip interconnects, and unified memory compute systems.',
  },
  {
    slug: 'frontier-models',
    parent: 'artificial-intelligence',
    name: 'Frontier Models & Research',
    description:
      'Reasoning architectures, local model inference, and enterprise artificial intelligence deployment.',
  },
  {
    slug: 'central-banks-reserves',
    parent: 'business',
    name: 'Central Banks & Reserves',
    description:
      'Sovereign gold reserves, monetary policy, and macroeconomic balance sheets.',
  },
  {
    slug: 'capital-markets',
    parent: 'business',
    name: 'Capital Markets & Fintech',
    description:
      'Instant cross-border settlement rails, corporate liquidity, and institutional asset flows.',
  },
  {
    slug: 'maritime-trade',
    parent: 'world',
    name: 'Maritime & Trade',
    description:
      'Container shipping lanes, digital port routing, and global supply chains.',
  },
  {
    slug: 'global-infrastructure',
    parent: 'world',
    name: 'Global Infrastructure',
    description:
      'Transcontinental rail corridors, alpine tunnels, and strategic engineering megaprojects.',
  },
  {
    slug: 'energy-climate',
    parent: 'world',
    name: 'Energy & Climate',
    description:
      'Deep-water offshore wind arrays, grid-scale storage, and international clean energy policy.',
  },
  {
    slug: 'national-infrastructure',
    parent: 'india',
    name: 'National Infrastructure',
    description:
      'High-speed rail corridors, freight expressways, ports, and urban transit expansion across India.',
  },
  {
    slug: 'digital-india',
    parent: 'india',
    name: 'Economy & Digital Public Infrastructure',
    description:
      'UPI settlement volume, domestic manufacturing policy, and semiconductor fabrication corridors.',
  },
  {
    slug: 'hyderabad-tech',
    parent: 'telangana',
    name: 'Hyderabad Tech & Pharma',
    description:
      'HITEC City global capability centers, life sciences clusters, and deep-tech startups in Telangana.',
  },
  {
    slug: 'regional-development',
    parent: 'telangana',
    name: 'Transit & Civic Infrastructure',
    description:
      'Hyderabad Metro rail expansion, regional ring corridors, and urban sustainability projects.',
  },
  {
    slug: 'cricket-international',
    parent: 'sports',
    name: 'International Cricket',
    description:
      'Test championships, white-ball tournaments, player workload analytics, and stadium infrastructure.',
  },
  {
    slug: 'athletics-leagues',
    parent: 'sports',
    name: 'Global Leagues & Athletics',
    description:
      'World track records, broadcast technology, and sports biomechanics across major global leagues.',
  },
  {
    slug: 'cinema-streaming',
    parent: 'entertainment',
    name: 'Cinema & Streaming',
    description:
      'Global theatrical box office shifts, international film festivals, and premium studio production.',
  },
  {
    slug: 'culture-media',
    parent: 'entertainment',
    name: 'Culture & Broadcast Media',
    description:
      'Virtual production stages, documentary filmmaking, and global music & cultural markets.',
  },
  {
    slug: 'game-development',
    parent: 'gaming',
    name: 'Studios & Game Engines',
    description:
      'Real-time path tracing, next-generation engine tooling, and independent studio economics.',
  },
  {
    slug: 'esports-hardware',
    parent: 'gaming',
    name: 'Esports & Gaming Hardware',
    description:
      'International tournament circuits, handheld PC silicon, and cloud streaming latency benchmarks.',
  },
  {
    slug: 'spaceflight-astronomy',
    parent: 'science',
    name: 'Spaceflight & Astronomy',
    description:
      'Lunar south pole landers, orbital propulsion, and deep-space exploration milestones.',
  },
  {
    slug: 'biotech-medicine',
    parent: 'science',
    name: 'Biotech & Medicine',
    description:
      'Phase 3 clinical trials, metabolic pharmacology, and peer-reviewed medical breakthroughs.',
  },
  {
    slug: 'competitive-exams',
    parent: 'education',
    name: 'Competitive Exams & Results',
    description:
      'NEET SS, JEE, UPSC, banking exam schedules, answer keys, cutoffs, and scorecards.',
  },
  {
    slug: 'admissions-careers',
    parent: 'education',
    name: 'Higher Ed & Careers',
    description:
      'Medical seat expansions, engineering fellowships, government internships, and university policy.',
  },
  {
    slug: 'public-health',
    parent: 'health',
    name: 'Public Health & Alerts',
    description:
      'WHO vaccine summits, epidemiological advisories, immunization campaigns, and disease preparedness.',
  },
  {
    slug: 'clinical-biopharma',
    parent: 'health',
    name: 'Clinical Care & Biopharma',
    description:
      'CNS therapeutics, metabolic drugs, hospital diagnostics, and evidence-based wellness science.',
  },
  {
    slug: 'electric-vehicles',
    parent: 'automotive',
    name: 'Electric Vehicles & Charging',
    description:
      'New EV SUV launches, high-voltage battery packs, range benchmarks, and charging networks.',
  },
  {
    slug: 'two-wheelers-suvs',
    parent: 'automotive',
    name: 'Two-Wheelers, SUVs & Safety',
    description:
      'Annual registration milestones, electric scooters, commercial transit fleets, and crash ratings.',
  },
  {
    slug: 'markets-banking',
    parent: 'finance',
    name: 'Banking, Rates & IPOs',
    description:
      'RBI debt rules, initial public offerings, home loan EMIs, NRI debt access, and equity flows.',
  },
  {
    slug: 'bullion-crypto',
    parent: 'finance',
    name: 'Gold, Silver & Digital Assets',
    description:
      'MCX bullion rates, sovereign bond yields, forex trends, and regulated cryptocurrency developments.',
  },
];

export const DEFAULT_SUBCATEGORY_BY_CATEGORY: Record<CategorySlug, SubcategorySlug> = {
  technology: 'cybersecurity-cryptography',
  'artificial-intelligence': 'ai-silicon',
  business: 'central-banks-reserves',
  world: 'maritime-trade',
  india: 'national-infrastructure',
  telangana: 'hyderabad-tech',
  sports: 'cricket-international',
  entertainment: 'cinema-streaming',
  gaming: 'game-development',
  science: 'spaceflight-astronomy',
  education: 'competitive-exams',
  health: 'public-health',
  automotive: 'electric-vehicles',
  finance: 'markets-banking',
};

export function getSubcategoriesByCategory(parent: CategorySlug): SubcategoryInfo[] {
  return SUBCATEGORIES.filter((sub) => sub.parent === parent);
}

export function getSubcategoryInfo(
  slug: string,
  parent?: CategorySlug
): SubcategoryInfo | undefined {
  return SUBCATEGORIES.find(
    (sub) => sub.slug === slug && (!parent || sub.parent === parent)
  );
}

export function resolveArticleSubcategory(
  article: Pick<
    Article,
    'category' | 'subcategory' | 'title' | 'deck' | 'trendingTopic' | 'tags'
  >
): SubcategoryInfo {
  if (article.subcategory) {
    const exact = getSubcategoryInfo(article.subcategory, article.category);
    if (exact) return exact;
  }

  const haystack = [
    article.title,
    article.deck,
    article.trendingTopic ?? '',
    ...article.tags,
  ]
    .join(' ')
    .toLowerCase();

  const keywordRules: {
    parent: CategorySlug;
    sub: SubcategorySlug;
    pattern: RegExp;
  }[] = [
    { parent: 'technology', sub: 'clean-mobility', pattern: /\b(ev|charging|vehicle|motorway|battery|mobility)\b/i },
    { parent: 'technology', sub: 'cybersecurity-cryptography', pattern: /\b(quantum|cryptograph|cyber|encrypt|security)\b/i },
    { parent: 'artificial-intelligence', sub: 'frontier-models', pattern: /\b(llm|model|agent|reasoning|inference|alignment)\b/i },
    { parent: 'artificial-intelligence', sub: 'ai-silicon', pattern: /\b(ai|silicon|photonic|chip|gpu|workstation|memory)\b/i },
    { parent: 'business', sub: 'capital-markets', pattern: /\b(payment|settlement|clearing|treasury|repo|equit|fintech|market)\b/i },
    { parent: 'business', sub: 'central-banks-reserves', pattern: /\b(central bank|gold|bullion|reserve|monetary)\b/i },
    { parent: 'world', sub: 'global-infrastructure', pattern: /\b(rail|tunnel|cable|corridor|freight|infrastructure)\b/i },
    { parent: 'world', sub: 'energy-climate', pattern: /\b(wind|turbine|grid|storage|geothermal|solar|offshore|climate)\b/i },
    { parent: 'world', sub: 'maritime-trade', pattern: /\b(ship|maritime|port|vessel|methanol|trade|suez)\b/i },
    { parent: 'india', sub: 'digital-india', pattern: /\b(upi|digital|semiconductor|fintech|startup)\b/i },
    { parent: 'india', sub: 'national-infrastructure', pattern: /\b(rail|corridor|bridge|expressway|port|india)\b/i },
    { parent: 'telangana', sub: 'regional-development', pattern: /\b(metro|transit|ring road|civic|water)\b/i },
    { parent: 'telangana', sub: 'hyderabad-tech', pattern: /\b(hyderabad|telangana|hitec|pharma|gcc|campus)\b/i },
    { parent: 'sports', sub: 'athletics-leagues', pattern: /\b(olympic|track|marathon|football|tennis|league)\b/i },
    { parent: 'sports', sub: 'cricket-international', pattern: /\b(cricket|stadium|test|wicket|pitch|innings)\b/i },
    { parent: 'entertainment', sub: 'culture-media', pattern: /\b(music|concert|television|documentary|culture)\b/i },
    { parent: 'entertainment', sub: 'cinema-streaming', pattern: /\b(film|cinema|box office|festival|studio|streaming)\b/i },
    { parent: 'gaming', sub: 'esports-hardware', pattern: /\b(esports|tournament|handheld|console|gpu)\b/i },
    { parent: 'gaming', sub: 'game-development', pattern: /\b(engine|studio|game|render|shader|developer)\b/i },
    { parent: 'science', sub: 'biotech-medicine', pattern: /\b(glp-1|pill|clinical|trial|biotech|medicine|neural|health)\b/i },
    { parent: 'science', sub: 'spaceflight-astronomy', pattern: /\b(lunar|nasa|space|orbit|lander|rocket|astronomy)\b/i },
    { parent: 'education', sub: 'admissions-careers', pattern: /\b(nmc|medical college|pg seat|internship|fellowship|university|scholarship|curriculum)\b/i },
    { parent: 'education', sub: 'competitive-exams', pattern: /\b(neet|jee|upsc|uppsc|ibps|exam|admit card|cutoff|answer key|result)\b/i },
    { parent: 'health', sub: 'clinical-biopharma', pattern: /\b(therapeutics|biopharma|drug|cns|therapy|clinical|hospital|nutrition)\b/i },
    { parent: 'health', sub: 'public-health', pattern: /\b(who|icmr|vaccine|tb|tuberculosis|virus|outbreak|public health)\b/i },
    { parent: 'automotive', sub: 'two-wheelers-suvs', pattern: /\b(registration|scooter|two-wheeler|bus|commercial|diesel|fleet)\b/i },
    { parent: 'automotive', sub: 'electric-vehicles', pattern: /\b(ev|electric|xev|mahindra|tesla|kwh|charging|battery|suv)\b/i },
    { parent: 'finance', sub: 'bullion-crypto', pattern: /\b(gold|silver|bullion|bitcoin|crypto|rupee|forex|currency)\b/i },
    { parent: 'finance', sub: 'markets-banking', pattern: /\b(ipo|rbi|repo|debt|nri|oci|loan|deposit|sensex|nifty)\b/i },
  ];

  for (const rule of keywordRules) {
    if (rule.parent === article.category && rule.pattern.test(haystack)) {
      const matched = getSubcategoryInfo(rule.sub, article.category);
      if (matched) return matched;
    }
  }

  const fallbackSlug = DEFAULT_SUBCATEGORY_BY_CATEGORY[article.category];
  return (
    getSubcategoryInfo(fallbackSlug, article.category) ?? SUBCATEGORIES[0]
  );
}

export function slugifyTag(tag: string): string {
  const ascii = tag
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii) return ascii;
  return encodeURIComponent(tag.trim().toLowerCase().replace(/\s+/g, '-'));
}

export function formatTagDisplayName(tag: string): string {
  return tag
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

export interface TagSummary {
  slug: string;
  name: string;
  count: number;
  categories: CategorySlug[];
}

export function collectAllTags(articles: Article[]): TagSummary[] {
  const map = new Map<
    string,
    { name: string; count: number; categories: Set<CategorySlug> }
  >();

  for (const article of articles) {
    const seenInArticle = new Set<string>();
    for (const rawTag of article.tags) {
      const slug = slugifyTag(rawTag);
      if (!slug || seenInArticle.has(slug)) continue;
      seenInArticle.add(slug);
      const displayName = formatTagDisplayName(rawTag);
      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
        existing.categories.add(article.category);
      } else {
        map.set(slug, {
          name: displayName,
          count: 1,
          categories: new Set([article.category]),
        });
      }
    }
  }

  return Array.from(map.entries())
    .map(([slug, data]) => ({
      slug,
      name: data.name,
      count: data.count,
      categories: Array.from(data.categories),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function getArticlesBySubcategory(
  articles: Article[],
  category: CategorySlug,
  subcategory: SubcategorySlug
): Article[] {
  return articles.filter(
    (article) =>
      article.category === category &&
      resolveArticleSubcategory(article).slug === subcategory
  );
}

export function getArticlesByTagSlug(
  articles: Article[],
  tagSlug: string
): { tagName: string | null; articles: Article[] } {
  const normalized = slugifyTag(tagSlug);
  let resolvedName: string | null = null;
  const matched = articles.filter((article) => {
    for (const rawTag of article.tags) {
      if (slugifyTag(rawTag) === normalized) {
        if (!resolvedName) resolvedName = formatTagDisplayName(rawTag);
        return true;
      }
    }
    return false;
  });
  return { tagName: resolvedName, articles: matched };
}

export interface AdaptiveVideoContext {
  viewportWidth: number;
  effectiveConnectionType?: 'slow-2g' | '2g' | '3g' | '4g';
  saveData?: boolean;
  supportsHls?: boolean;
  supportsWebm?: boolean;
}

export function selectAdaptiveVideoRendition(
  renditions: VideoRendition[],
  hlsUrl: string | undefined,
  ctx: AdaptiveVideoContext
): VideoRendition | null {
  if (hlsUrl && ctx.supportsHls && !ctx.saveData) {
    return {
      src: hlsUrl,
      type: 'application/vnd.apple.mpegurl',
      width: 1920,
      height: 1080,
      bitrateKbps: 2800,
      label: 'Adaptive HLS (Auto)',
    };
  }

  if (!renditions.length) return null;

  let maxTargetWidth =
    ctx.viewportWidth >= 1024 ? 1280 : ctx.viewportWidth >= 640 ? 960 : 640;
  if (
    ctx.saveData ||
    ctx.effectiveConnectionType === 'slow-2g' ||
    ctx.effectiveConnectionType === '2g'
  ) {
    maxTargetWidth = 480;
  } else if (ctx.effectiveConnectionType === '3g') {
    maxTargetWidth = Math.min(maxTargetWidth, 720);
  }

  const preferredType = ctx.supportsWebm ? 'video/webm' : 'video/mp4';
  const sameCodec = renditions.filter((r) => r.type === preferredType);
  const pool = sameCodec.length > 0 ? sameCodec : renditions;

  const sortedAsc = [...pool].sort((a, b) => a.width - b.width);
  const withinBudget = sortedAsc.filter((r) => r.width <= maxTargetWidth);

  return withinBudget.length > 0
    ? withinBudget[withinBudget.length - 1]
    : sortedAsc[0];
}
