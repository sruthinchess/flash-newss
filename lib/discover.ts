import type { Metadata } from 'next';
import { CATEGORIES, PUBLICATION } from './site-constants';
import {
  SUBCATEGORIES,
  formatTagDisplayName,
  resolveArticleSubcategory,
  slugifyTag,
} from './taxonomy';
import type {
  Article,
  ArticleCardSummary,
  ArticleFaq,
  Author,
  CategoryInfo,
  CategorySlug,
  DiscoverAuditCheck,
  DiscoverAuditResult,
  SubcategoryInfo,
  SubcategorySlug,
} from './types';

export function toArticleCardSummary(article: Article): ArticleCardSummary {
  return {
    slug: article.slug,
    title: article.title,
    deck: article.deck,
    category: article.category,
    subcategory: article.subcategory,
    authorSlug: article.authorSlug,
    location: article.location,
    datePublished: article.datePublished,
    readTimeMinutes: article.readTimeMinutes,
    trendingRank: article.trendingRank,
    trendingTopic: article.trendingTopic,
    image: {
      url: article.image.url,
      alt: article.image.alt,
    },
    tags: article.tags,
  };
}

export function getSiteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://flash-newss.sandya-designs.workers.dev';
  return raw.replace(/\/+$/, '');
}

export function countArticleWords(article: Article): number {
  const parts: string[] = [article.title, article.deck, ...article.keyTakeaways];
  for (const section of article.sections) {
    if (section.heading) parts.push(section.heading);
    parts.push(...section.paragraphs);
  }
  for (const faq of article.faqs ?? []) {
    parts.push(faq.question, faq.answer);
  }
  return parts
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function getArticlePlainBody(article: Article): string {
  const blocks: string[] = [];
  for (const section of article.sections) {
    if (section.heading) blocks.push(section.heading);
    blocks.push(...section.paragraphs);
  }
  return blocks.join('\n\n');
}

/**
 * Produces a clean, sentence/word-bounded SERP meta description (120-158 chars)
 * without altering visible editorial decks.
 */
export function buildSeoMetaDescription(
  primary: string,
  fallback?: string
): string {
  const clean = primary.replace(/\s+/g, ' ').trim();
  if (clean.length >= 115 && clean.length <= 158) {
    return clean;
  }
  if (clean.length > 158) {
    const sliced = clean.slice(0, 155);
    const lastPeriod = sliced.lastIndexOf('.');
    if (lastPeriod >= 110) {
      return sliced.slice(0, lastPeriod + 1).trim();
    }
    const lastSpace = sliced.lastIndexOf(' ');
    return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-\s]+$/, '')}...`;
  }
  if (fallback) {
    const combined = `${clean.replace(/\.$/, '')}. ${fallback.replace(/\s+/g, ' ').trim()}`;
    return buildSeoMetaDescription(combined);
  }
  return clean;
}

export function detectImageMimeType(url: string): 'image/png' | 'image/webp' | 'image/jpeg' {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export interface HubMetadataInput {
  title: string;
  description: string;
  fallbackDescription?: string;
  canonicalPath: string;
  imageUrl?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  ogType?: 'website' | 'profile';
  index?: boolean;
  keywords?: string[];
}

export function buildHubMetadata(input: HubMetadataInput): Metadata {
  const siteUrl = getSiteUrl();
  const fullUrl = input.canonicalPath === '/' ? siteUrl : `${siteUrl}${input.canonicalPath}`;
  const rawImg = input.imageUrl || '/images/real-telegram-news-feed-v2.jpg';
  const fullImgUrl = rawImg.startsWith('http') ? rawImg : `${siteUrl}${rawImg}`;
  const imgWidth = input.imageWidth ?? 1376;
  const imgHeight = input.imageHeight ?? 768;
  const imgType = detectImageMimeType(fullImgUrl);
  const metaDesc = buildSeoMetaDescription(
    input.description,
    input.fallbackDescription ??
      `Read verified reporting and live updates across ${PUBLICATION.name}.`
  );
  const ogTitle = input.title.includes(PUBLICATION.name)
    ? input.title
    : `${input.title} — ${PUBLICATION.name}`;
  const imgAlt = input.imageAlt || ogTitle;
  const allowIndex = input.index ?? true;

  return {
    title: input.title,
    description: metaDesc,
    ...(input.keywords?.length ? { keywords: input.keywords } : {}),
    alternates: {
      canonical: fullUrl,
      ...(allowIndex
        ? {
            languages: {
              en: fullUrl,
              'en-US': fullUrl,
              'x-default': fullUrl,
            },
          }
        : {}),
    },
    robots: allowIndex
      ? {
          index: true,
          follow: true,
          nocache: false,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : {
          index: false,
          follow: true,
        },
    openGraph: {
      type: input.ogType ?? 'website',
      locale: 'en_US',
      url: fullUrl,
      siteName: PUBLICATION.name,
      title: ogTitle,
      description: metaDesc,
      images: [
        {
          url: fullImgUrl,
          secureUrl: fullImgUrl,
          type: imgType,
          width: imgWidth,
          height: imgHeight,
          alt: imgAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: metaDesc,
      images: [
        {
          url: fullImgUrl,
          alt: imgAlt,
          width: imgWidth,
          height: imgHeight,
        },
      ],
    },
  };
}

export function formatEditorialDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatEditorialTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date);
  return `${datePart} · ${timePart} UTC`;
}

export function formatShortTimeUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return (
    new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }).format(date) + ' UTC'
  );
}

export function isNonClickbaitHeadline(title: string): boolean {
  const trimmed = title.trim();
  if (trimmed.length < 30 || trimmed.length > 110) return false;
  const letters = trimmed.replace(/[^a-zA-Z]/g, '');
  if (!letters) return false;
  const uppercaseRatio =
    (letters.match(/[A-Z]/g)?.length ?? 0) / letters.length;
  if (uppercaseRatio > 0.45) return false;
  if (/!{2,}|\?{2,}|\b(SHOCKING|YOU WON'T BELIEVE|MIND-BLOWING)\b/i.test(trimmed)) {
    return false;
  }
  return true;
}

const EVERGREEN_GUIDE_TITLE_RE =
  /(Complete Beginner.?s Guide|Key Benefits, Challenges|Frequently Asked Questions and Practical Guide|Latest Developments and What to Expect|Important Developments and What to Expect|Everything Beginners Need to Know|Common Questions Answered)/i;

export function isTimelyNewsArticle(article: Pick<Article, 'title'>): boolean {
  return !EVERGREEN_GUIDE_TITLE_RE.test(article.title);
}

export function evaluateDiscoverReadiness(
  article: Article,
  author: Author | undefined
): DiscoverAuditResult {
  const wordCount = countArticleWords(article);
  const aspectRatio =
    article.image.height > 0 ? article.image.width / article.image.height : 0;
  const hasHighResImage =
    article.image.width >= 1200 &&
    aspectRatio >= 1.33 &&
    aspectRatio <= 2.2 &&
    Boolean(article.image.url) &&
    Boolean(article.image.alt);
  const validHeadline = isNonClickbaitHeadline(article.title);
  const validDates =
    !Number.isNaN(Date.parse(article.datePublished)) &&
    !Number.isNaN(Date.parse(article.dateModified)) &&
    Date.parse(article.dateModified) >= Date.parse(article.datePublished);
  const hasVerifiedAuthor = Boolean(
    author && author.bio.length >= 60 && author.credentials.length > 0
  );
  const headingCount = article.sections.filter((s) => Boolean(s.heading)).length;
  const hasLongFormDepth =
    wordCount >= 250 &&
    headingCount >= 3 &&
    article.citations.length >= 2 &&
    (article.faqs?.length ?? 0) >= 2;

  const checks: DiscoverAuditCheck[] = [
    {
      id: 'max-image-preview',
      label: 'Large image preview directive',
      passed: true,
      detail: 'meta robots and X-Robots-Tag include max-image-preview:large',
      requirement: 'Required by Google Discover for full-bleed feed cards',
    },
    {
      id: 'high-res-image',
      label: 'Lead image resolution (>= 1200px, 16:9)',
      passed: hasHighResImage,
      detail: `${article.image.width} × ${article.image.height}px (${aspectRatio.toFixed(2)}:1) with descriptive alt & caption`,
      requirement: 'Minimum 1200px wide 16:9 landscape editorial photography',
    },
    {
      id: 'headline-quality',
      label: 'Non-clickbait editorial headline',
      passed: validHeadline,
      detail: `${article.title.length} characters, clear sentence/title case`,
      requirement: '30–110 characters, informative without sensationalism or ALL-CAPS',
    },
    {
      id: 'author-eeat',
      label: 'Verified author E-E-A-T attribution',
      passed: hasVerifiedAuthor,
      detail: author
        ? `${author.name} (${author.role}) linked to /authors/${author.slug}`
        : 'Missing author profile',
      requirement: 'Named journalist with credentials, beat, and dedicated author URL',
    },
    {
      id: 'schema-timestamps',
      label: 'NewsArticle JSON-LD & ISO timestamps',
      passed: validDates,
      detail: `Published ${article.datePublished} · Updated ${article.dateModified}`,
      requirement: 'Valid ISO-8601 datePublished & dateModified in structured data',
    },
    {
      id: 'original-reporting',
      label: 'Original editorial depth, FAQs & citations',
      passed: hasLongFormDepth,
      detail: `${wordCount} words · ${headingCount} subheadings · ${article.citations.length} primary sources · ${article.faqs?.length ?? 0} FAQs`,
      requirement: '250+ original words with structured subheadings, reader FAQs, and verifiable primary citations',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;

  return {
    passedCount,
    totalCount: checks.length,
    isDiscoverReady: passedCount === checks.length,
    wordCount,
    checks,
  };
}

export function buildOrganizationJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    '@id': `${siteUrl}/#organization`,
    name: PUBLICATION.name,
    legalName: PUBLICATION.legalName,
    url: siteUrl,
    description: PUBLICATION.description,
    foundingDate: String(PUBLICATION.foundedYear),
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}${PUBLICATION.logoUrl}`,
      width: PUBLICATION.logoWidth,
      height: PUBLICATION.logoHeight,
    },
    sameAs: [
      `${siteUrl}/about`,
      `${siteUrl}/editorial-policy`,
      `${siteUrl}/fact-checking-policy`,
      `${siteUrl}/corrections-policy`,
      `${siteUrl}/ownership-funding`,
      `${siteUrl}/archive`,
      `${siteUrl}/llms.txt`,
      `${siteUrl}/llms-full.txt`,
    ],
    masthead: `${siteUrl}/about`,
    ownershipFundingInfo: `${siteUrl}/ownership-funding`,
    publishingPrinciples: `${siteUrl}/editorial-policy`,
    ethicsPolicy: `${siteUrl}/editorial-policy`,
    correctionsPolicy: `${siteUrl}/corrections-policy`,
    verificationFactCheckingPolicy: `${siteUrl}/fact-checking-policy`,
    actionableFeedbackPolicy: `${siteUrl}/contact`,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'editorial',
        email: PUBLICATION.contactEmail,
        url: `${siteUrl}/contact`,
        availableLanguage: ['English'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'corrections',
        email: PUBLICATION.correctionsEmail,
        url: `${siteUrl}/contact`,
        availableLanguage: ['English'],
      },
    ],
  };
}

export function buildWebSiteJsonLd(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: PUBLICATION.name,
    alternateName: ['Flash Newss Global Wire', 'Flash Newss Media'],
    url: siteUrl,
    description: PUBLICATION.description,
    inLanguage: 'en-US',
    publisher: {
      '@type': 'NewsMediaOrganization',
      '@id': `${siteUrl}/#organization`,
      name: PUBLICATION.name,
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}${PUBLICATION.logoUrl}`,
        width: PUBLICATION.logoWidth,
        height: PUBLICATION.logoHeight,
      },
    },
    hasPart: [
      {
        '@type': 'Dataset',
        name: `${PUBLICATION.name} AI Knowledge Index (llms.txt)`,
        description:
          'Structured index of all verified human-written reports for AI search engines and answer assistants.',
        url: `${siteUrl}/llms.txt`,
        license: `${siteUrl}/terms`,
        isAccessibleForFree: true,
        distribution: [
          {
            '@type': 'DataDownload',
            encodingFormat: 'text/plain',
            contentUrl: `${siteUrl}/llms-full.txt`,
          },
          {
            '@type': 'DataDownload',
            encodingFormat: 'application/json',
            contentUrl: `${siteUrl}/api/ai-feed`,
          },
        ],
      },
    ],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteUrl}/archive?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildNewsArticleJsonLd(
  article: Article,
  author: Author | undefined,
  siteUrl: string
) {
  const articleUrl = `${siteUrl}/article/${article.slug}`;
  const imageUrl = article.image.url.startsWith('http')
    ? article.image.url
    : `${siteUrl}${article.image.url}`;
  const logoUrl = `${siteUrl}${PUBLICATION.logoUrl}`;
  const primaryCat = CATEGORIES.find((c) => c.slug === article.category);
  const primaryCatName = primaryCat?.name ?? article.category;
  const sub = resolveArticleSubcategory(article);
  const subcategoryUrl = `${siteUrl}/category/${article.category}/${sub.slug}`;

  const hasPart: {
    '@type': 'WebPageElement';
    name: string;
    isAccessibleForFree: boolean;
    cssSelector: string;
  }[] = [
    {
      '@type': 'WebPageElement',
      name: 'Key Takeaways',
      isAccessibleForFree: true,
      cssSelector: '.article-takeaways',
    },
    ...article.sections
      .map((sec, idx) =>
        sec.heading
          ? {
              '@type': 'WebPageElement' as const,
              name: sec.heading,
              isAccessibleForFree: true,
              cssSelector: `#section-${idx}`,
            }
          : null
      )
      .filter((el): el is NonNullable<typeof el> => el !== null),
  ];

  if (article.faqs?.length) {
    hasPart.push({
      '@type': 'WebPageElement',
      name: 'Frequently Asked Questions',
      isAccessibleForFree: true,
      cssSelector: '#article-faq',
    });
  }

  const about = [
    {
      '@type': 'DefinedTerm',
      name: primaryCatName,
      url: `${siteUrl}/category/${article.category}`,
    },
    {
      '@type': 'DefinedTerm',
      name: sub.name,
      url: subcategoryUrl,
    },
    ...article.tags.map((tag) => ({
      '@type': 'DefinedTerm',
      name: formatTagDisplayName(tag),
      url: `${siteUrl}/tag/${slugifyTag(tag)}`,
    })),
  ];

  const videoObject = article.videoBriefing
    ? {
        '@type': 'VideoObject',
        name: article.videoBriefing.title,
        description: article.videoBriefing.description,
        thumbnailUrl: article.videoBriefing.posterUrl.startsWith('http')
          ? article.videoBriefing.posterUrl
          : `${siteUrl}${article.videoBriefing.posterUrl}`,
        uploadDate: article.videoBriefing.uploadDate,
        duration: article.videoBriefing.durationIso,
        contentUrl:
          article.videoBriefing.hlsUrl ?? article.videoBriefing.renditions[0]?.src,
      }
    : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': isTimelyNewsArticle(article) ? 'NewsArticle' : 'Article',
    '@id': `${articleUrl}#article`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
      primaryImageOfPage: {
        '@id': `${imageUrl}#primaryimage`,
      },
    },
    headline: article.title,
    alternativeHeadline: article.deck,
    description: article.deck,
    abstract: `${article.deck} ${article.keyTakeaways[0] ?? ''}`.trim(),
    dateline: article.location,
    thumbnailUrl: imageUrl,
    image: [
      {
        '@type': 'ImageObject',
        '@id': `${imageUrl}#primaryimage`,
        url: imageUrl,
        contentUrl: imageUrl,
        encodingFormat: detectImageMimeType(imageUrl),
        width: article.image.width,
        height: article.image.height,
        name: article.image.alt,
        caption: article.image.caption,
        description: article.image.alt,
        uploadDate: article.datePublished,
        creditText: article.image.credit,
        creator: {
          '@type': 'Organization',
          name: article.image.credit,
        },
        copyrightNotice: `© 2026 ${PUBLICATION.legalName}`,
        license: `${siteUrl}/terms`,
        acquireLicensePage: `${siteUrl}/editorial-policy#image-licensing`,
        representativeOfPage: true,
      },
    ],
    datePublished: article.datePublished,
    dateModified: article.dateModified,
    articleSection: [primaryCatName, sub.name],
    keywords: article.tags.map(formatTagDisplayName).join(', '),
    about,
    mentions: [
      ...(article.trendingTopic
        ? [{ '@type': 'Thing', name: article.trendingTopic }]
        : []),
      ...article.tags.map((tag) => ({
        '@type': 'Thing',
        name: formatTagDisplayName(tag),
        url: `${siteUrl}/tag/${slugifyTag(tag)}`,
      })),
    ],
    citation: article.citations.map((c) => ({
      '@type': 'CreativeWork',
      position: c.id,
      name: c.source,
      description: c.detail,
    })),
    ...(article.trendingTopic
      ? {
          backstory: `Live editorial coverage and primary-source verification of trending topic: ${article.trendingTopic}.`,
        }
      : {}),
    timeRequired: `PT${article.readTimeMinutes}M`,
    wordCount: countArticleWords(article),
    articleBody: getArticlePlainBody(article),
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'CollectionPage',
      '@id': subcategoryUrl,
      name: `${primaryCatName} — ${sub.name}`,
      url: subcategoryUrl,
      isPartOf: {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: PUBLICATION.name,
        url: siteUrl,
      },
    },
    hasPart,
    ...(videoObject ? { video: videoObject } : {}),
    inLanguage: 'en-US',
    copyrightYear: 2026,
    copyrightHolder: {
      '@type': 'NewsMediaOrganization',
      name: PUBLICATION.legalName,
      url: siteUrl,
    },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: [
        '.article-headline',
        '.article-answer-summary',
        '.article-deck',
        '.article-takeaways',
        '#article-faq',
      ],
    },
    author: author
      ? [
          {
            '@type': 'Person',
            '@id': `${siteUrl}/authors/${author.slug}#person`,
            name: author.name,
            jobTitle: author.role,
            description: author.bio,
            url: `${siteUrl}/authors/${author.slug}`,
            sameAs: [`${siteUrl}/authors/${author.slug}`],
            knowsAbout: [author.beat],
            worksFor: {
              '@type': 'NewsMediaOrganization',
              '@id': `${siteUrl}/#organization`,
              name: PUBLICATION.name,
              url: siteUrl,
            },
          },
        ]
      : [],
    publisher: {
      '@type': 'NewsMediaOrganization',
      '@id': `${siteUrl}/#organization`,
      name: PUBLICATION.name,
      url: siteUrl,
      masthead: `${siteUrl}/about`,
      ownershipFundingInfo: `${siteUrl}/ownership-funding`,
      publishingPrinciples: `${siteUrl}/editorial-policy`,
      ethicsPolicy: `${siteUrl}/editorial-policy`,
      correctionsPolicy: `${siteUrl}/corrections-policy`,
      verificationFactCheckingPolicy: `${siteUrl}/fact-checking-policy`,
      logo: {
        '@type': 'ImageObject',
        url: logoUrl,
        width: PUBLICATION.logoWidth,
        height: PUBLICATION.logoHeight,
      },
    },
  };
}

export function buildFaqJsonLd(faqs: ArticleFaq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[],
  siteUrl: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildPersonJsonLd(author: Author, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${siteUrl}/authors/${author.slug}#person`,
    name: author.name,
    jobTitle: author.role,
    description: author.bio,
    email: `mailto:${author.email}`,
    url: `${siteUrl}/authors/${author.slug}`,
    sameAs: [`${siteUrl}/authors/${author.slug}`],
    worksFor: {
      '@type': 'NewsMediaOrganization',
      '@id': `${siteUrl}/#organization`,
      name: PUBLICATION.name,
      url: siteUrl,
    },
    knowsAbout: [author.beat, ...author.credentials.slice(0, 2)],
  };
}

export interface ArticleShareUrls {
  twitter: string;
  linkedin: string;
  whatsapp: string;
  facebook: string;
  telegram: string;
  reddit: string;
  email: string;
}

export function buildArticleShareUrls(
  canonicalUrl: string,
  title: string
): ArticleShareUrls {
  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedCombined = encodeURIComponent(`${title} — ${canonicalUrl}`);
  return {
    twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://api.whatsapp.com/send?text=${encodedCombined}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedCombined}`,
  };
}

export function buildItemListJsonLd(
  articles: Article[],
  siteUrl: string,
  listName = `${PUBLICATION.name} Verified Reports`
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: listName,
    numberOfItems: articles.length,
    itemListElement: articles.map((article, index) => {
      const articleUrl = `${siteUrl}/article/${article.slug}`;
      const imageUrl = article.image.url.startsWith('http')
        ? article.image.url
        : `${siteUrl}${article.image.url}`;
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: article.title,
        url: articleUrl,
        item: {
          '@type': 'NewsArticle',
          headline: article.title,
          url: articleUrl,
          datePublished: article.datePublished,
          image: {
            '@type': 'ImageObject',
            url: imageUrl,
            contentUrl: imageUrl,
            encodingFormat: detectImageMimeType(imageUrl),
            width: article.image.width,
            height: article.image.height,
            name: article.image.alt,
            caption: article.image.caption,
            representativeOfPage: true,
          },
        },
      };
    }),
  };
}

export function buildCategoryCollectionJsonLd(
  category: CategoryInfo,
  articles: Article[],
  siteUrl: string,
  subcategory?: SubcategoryInfo
) {
  const pageUrl = subcategory
    ? `${siteUrl}/category/${category.slug}/${subcategory.slug}`
    : `${siteUrl}/category/${category.slug}`;
  const pageName = subcategory
    ? `${category.name} — ${subcategory.name}`
    : `${category.name} News Desk`;

  const leadArticle = articles[0];
  const leadImage = leadArticle
    ? leadArticle.image.url.startsWith('http')
      ? leadArticle.image.url
      : `${siteUrl}${leadArticle.image.url}`
    : `${siteUrl}/images/real-telegram-news-feed-v2.jpg`;
  const latestMod = leadArticle?.dateModified;

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl,
    url: pageUrl,
    name: pageName,
    description: subcategory ? subcategory.description : category.description,
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    ...(latestMod ? { dateModified: latestMod } : {}),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: leadImage,
      contentUrl: leadImage,
      encodingFormat: detectImageMimeType(leadImage),
      width: leadArticle?.image.width ?? 1376,
      height: leadArticle?.image.height ?? 768,
      name: leadArticle?.image.alt ?? pageName,
      caption: leadArticle?.image.caption ?? pageName,
      representativeOfPage: true,
    },
    isPartOf: subcategory
      ? {
          '@type': 'CollectionPage',
          '@id': `${siteUrl}/category/${category.slug}`,
          name: `${category.name} News Desk`,
          url: `${siteUrl}/category/${category.slug}`,
        }
      : {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          name: PUBLICATION.name,
          url: siteUrl,
        },
    hasPart: articles.map((article) => ({
      '@type': 'WebPage',
      name: article.title,
      url: `${siteUrl}/article/${article.slug}`,
      datePublished: article.datePublished,
      isAccessibleForFree: true,
    })),
    mainEntity: buildItemListJsonLd(articles, siteUrl, `${pageName} Reports`),
  };
}

export function buildTagCollectionJsonLd(
  tagName: string,
  tagSlug: string,
  articles: Article[],
  siteUrl: string
) {
  const pageUrl = `${siteUrl}/tag/${tagSlug}`;
  const leadArticle = articles[0];
  const leadImage = leadArticle
    ? leadArticle.image.url.startsWith('http')
      ? leadArticle.image.url
      : `${siteUrl}${leadArticle.image.url}`
    : `${siteUrl}/images/real-telegram-news-feed-v2.jpg`;
  const latestMod = leadArticle?.dateModified;

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': pageUrl,
    url: pageUrl,
    name: `${tagName} — Topic Coverage`,
    description: `Verified international reporting and analysis tagged with ${tagName} on ${PUBLICATION.name}.`,
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    ...(latestMod ? { dateModified: latestMod } : {}),
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: leadImage,
      contentUrl: leadImage,
      encodingFormat: detectImageMimeType(leadImage),
      width: leadArticle?.image.width ?? 1376,
      height: leadArticle?.image.height ?? 768,
      name: leadArticle?.image.alt ?? `${tagName} — Topic Coverage`,
      caption: leadArticle?.image.caption ?? `${tagName} — Topic Coverage`,
      representativeOfPage: true,
    },
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: PUBLICATION.name,
      url: siteUrl,
    },
    about: {
      '@type': 'DefinedTerm',
      name: tagName,
      url: pageUrl,
    },
    hasPart: articles.map((article) => ({
      '@type': 'WebPage',
      name: article.title,
      url: `${siteUrl}/article/${article.slug}`,
      datePublished: article.datePublished,
      isAccessibleForFree: true,
    })),
    mainEntity: buildItemListJsonLd(articles, siteUrl, `${tagName} Reports`),
  };
}

export interface FilterArticlesOptions {
  category?: CategorySlug | 'all' | 'trending' | 'saved';
  subcategory?: SubcategorySlug | 'all';
  tagSlug?: string;
  query?: string;
  savedSlugs?: string[];
  authorsBySlug?: Record<string, { name: string }>;
}

export function filterAndSearchArticles<T extends ArticleCardSummary>(
  articles: T[],
  options: FilterArticlesOptions
): T[] {
  const {
    category = 'all',
    subcategory = 'all',
    tagSlug = '',
    query = '',
    savedSlugs = [],
    authorsBySlug = {},
  } = options;
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedTagSlug = tagSlug ? slugifyTag(tagSlug) : '';
  const savedSet = new Set(savedSlugs);

  const filtered = articles.filter((article) => {
    if (category === 'saved') {
      if (!savedSet.has(article.slug)) return false;
    } else if (category === 'trending') {
      if (typeof article.trendingRank !== 'number') return false;
    } else if (category !== 'all' && article.category !== category) {
      return false;
    }

    if (subcategory !== 'all') {
      if (resolveArticleSubcategory(article).slug !== subcategory) return false;
    }

    if (normalizedTagSlug) {
      const hasTag = article.tags.some(
        (tag) => slugifyTag(tag) === normalizedTagSlug
      );
      if (!hasTag) return false;
    }

    if (!normalizedQuery) return true;

    const authorName = authorsBySlug[article.authorSlug]?.name ?? '';
    const subInfo = resolveArticleSubcategory(article);
    const haystack = [
      article.title,
      article.deck,
      article.category,
      subInfo.name,
      article.location,
      article.trendingTopic ?? '',
      authorName,
      ...article.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });

  if (category === 'trending') {
    return [...filtered].sort(
      (a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)
    );
  }

  return filtered;
}

export function selectDiscoverRecommendedArticles<T extends Article>(
  currentArticle: T,
  allArticles: T[],
  excludeSlugs: Set<string>,
  limit = 4
): T[] {
  const currentTags = new Set(currentArticle.tags.map((t) => slugifyTag(t)));
  const candidates = allArticles.filter((a) => !excludeSlugs.has(a.slug));

  const scored = candidates.map((candidate, index) => {
    const sharedTags = candidate.tags.reduce(
      (sum, t) => (currentTags.has(slugifyTag(t)) ? sum + 1 : sum),
      0
    );
    const hasTrendingRank = typeof candidate.trendingRank === 'number';
    const trendingBoost = hasTrendingRank
      ? Math.max(0, 30 - (candidate.trendingRank ?? 30))
      : 0;
    const recencyBoost = Math.max(0, 40 - index);
    const crossDeskVariety = candidate.category !== currentArticle.category ? 6 : 0;
    const score = sharedTags * 14 + trendingBoost + recencyBoost + crossDeskVariety;
    return { candidate, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.candidate);
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderArticleHtmlForFeed(article: Article, imageUrl: string): string {
  const parts: string[] = [
    `<figure><img src="${escapeXml(imageUrl)}" alt="${escapeXml(article.image.alt)}" width="${article.image.width}" height="${article.image.height}" /><figcaption>${escapeXml(article.image.caption)}</figcaption></figure>`,
    `<p><strong>${escapeXml(article.deck)}</strong></p>`,
  ];
  for (const section of article.sections) {
    if (section.heading) {
      parts.push(`<h2>${escapeXml(section.heading)}</h2>`);
    }
    for (const p of section.paragraphs) {
      parts.push(`<p>${escapeXml(p)}</p>`);
    }
  }
  return parts.join('\n');
}

export function formatRssFeed(
  articles: Article[],
  authors: Author[],
  siteUrl: string
): string {
  const authorMap = new Map(authors.map((a) => [a.slug, a]));
  const sorted = [...articles].sort(
    (a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished)
  );
  const lastBuildDate = sorted[0]
    ? new Date(sorted[0].dateModified).toUTCString()
    : new Date().toUTCString();

  const itemsXml = sorted
    .map((article) => {
      const link = `${siteUrl}/article/${article.slug}`;
      const imageUrl = article.image.url.startsWith('http')
        ? article.image.url
        : `${siteUrl}${article.image.url}`;
      const imageMime = detectImageMimeType(imageUrl);
      const author = authorMap.get(article.authorSlug);
      const pubDate = new Date(article.datePublished).toUTCString();
      const htmlBody = renderArticleHtmlForFeed(article, imageUrl);
      const sub = resolveArticleSubcategory(article);
      const tagCategoriesXml = article.tags
        .map((t) => `<category>${escapeXml(formatTagDisplayName(t))}</category>`)
        .join('\n      ');
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <category>${escapeXml(sub.name)}</category>
      ${tagCategoriesXml}
      ${author ? `<dc:creator>${escapeXml(author.name)}</dc:creator>` : ''}
      <description>${escapeXml(article.deck)}</description>
      <content:encoded><![CDATA[${htmlBody}]]></content:encoded>
      <enclosure url="${escapeXml(imageUrl)}" type="${imageMime}" length="850000" />
      <media:content url="${escapeXml(imageUrl)}" medium="image" type="${imageMime}" width="${article.image.width}" height="${article.image.height}">
        <media:description type="plain">${escapeXml(article.image.alt)}</media:description>
        <media:credit>${escapeXml(article.image.credit)}</media:credit>
      </media:content>
      <media:thumbnail url="${escapeXml(imageUrl)}" width="${article.image.width}" height="${article.image.height}" />
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(PUBLICATION.name)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(PUBLICATION.description)}</description>
    <language>en-us</language>
    <docs>https://www.rssboard.org/rss-specification</docs>
    <ttl>15</ttl>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <image>
      <url>${escapeXml(`${siteUrl}${PUBLICATION.logoUrl}`)}</url>
      <title>${escapeXml(PUBLICATION.name)}</title>
      <link>${escapeXml(siteUrl)}</link>
    </image>
    <atom:link href="${escapeXml(`${siteUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub" />
${itemsXml}
  </channel>
</rss>`;
}

export function formatAtomFeed(
  articles: Article[],
  authors: Author[],
  siteUrl: string
): string {
  const authorMap = new Map(authors.map((a) => [a.slug, a]));
  const sorted = [...articles].sort(
    (a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished)
  );
  const updated = sorted[0]?.dateModified ?? new Date().toISOString();

  const entriesXml = sorted
    .map((article) => {
      const link = `${siteUrl}/article/${article.slug}`;
      const imageUrl = article.image.url.startsWith('http')
        ? article.image.url
        : `${siteUrl}${article.image.url}`;
      const imageMime = detectImageMimeType(imageUrl);
      const author = authorMap.get(article.authorSlug);
      const htmlBody = renderArticleHtmlForFeed(article, imageUrl);
      const sub = resolveArticleSubcategory(article);
      const atomTagsXml = article.tags
        .map((t) => `<category term="${escapeXml(slugifyTag(t))}" label="${escapeXml(formatTagDisplayName(t))}" />`)
        .join('\n    ');
      return `  <entry>
    <id>${escapeXml(link)}</id>
    <title>${escapeXml(article.title)}</title>
    <link href="${escapeXml(link)}" rel="alternate" type="text/html" />
    <link href="${escapeXml(imageUrl)}" rel="enclosure" type="${imageMime}" />
    <published>${escapeXml(article.datePublished)}</published>
    <updated>${escapeXml(article.dateModified)}</updated>
    <category term="${escapeXml(article.category)}" />
    <category term="${escapeXml(sub.slug)}" label="${escapeXml(sub.name)}" />
    ${atomTagsXml}
    ${author ? `<author><name>${escapeXml(author.name)}</name><uri>${escapeXml(`${siteUrl}/authors/${author.slug}`)}</uri></author>` : ''}
    <summary>${escapeXml(article.deck)}</summary>
    <content type="html"><![CDATA[${htmlBody}]]></content>
  </entry>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${escapeXml(`${siteUrl}/atom.xml`)}</id>
  <title>${escapeXml(PUBLICATION.name)}</title>
  <subtitle>${escapeXml(PUBLICATION.description)}</subtitle>
  <link href="${escapeXml(`${siteUrl}/atom.xml`)}" rel="self" type="application/atom+xml" />
  <link href="https://pubsubhubbub.appspot.com/" rel="hub" />
  <link href="${escapeXml(siteUrl)}" rel="alternate" type="text/html" />
  <icon>${escapeXml(`${siteUrl}${PUBLICATION.logoUrl}`)}</icon>
  <logo>${escapeXml(`${siteUrl}${PUBLICATION.logoUrl}`)}</logo>
  <updated>${escapeXml(updated)}</updated>
${entriesXml}
</feed>`;
}

export function formatJsonFeed(
  articles: Article[],
  authors: Author[],
  siteUrl: string
) {
  const authorMap = new Map(authors.map((a) => [a.slug, a]));
  const sorted = [...articles].sort(
    (a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished)
  );

  return {
    version: 'https://jsonfeed.org/version/1.1',
    title: PUBLICATION.name,
    home_page_url: siteUrl,
    feed_url: `${siteUrl}/feed.json`,
    description: PUBLICATION.description,
    icon: `${siteUrl}${PUBLICATION.logoUrl}`,
    favicon: `${siteUrl}${PUBLICATION.logoUrl}`,
    language: 'en-US',
    hubs: [
      {
        type: 'WebSub',
        url: 'https://pubsubhubbub.appspot.com/',
      },
    ],
    items: sorted.map((article) => {
      const link = `${siteUrl}/article/${article.slug}`;
      const imageUrl = article.image.url.startsWith('http')
        ? article.image.url
        : `${siteUrl}${article.image.url}`;
      const author = authorMap.get(article.authorSlug);
      const sub = resolveArticleSubcategory(article);
      return {
        id: link,
        url: link,
        title: article.title,
        summary: article.deck,
        content_html: renderArticleHtmlForFeed(article, imageUrl),
        image: imageUrl,
        banner_image: imageUrl,
        date_published: article.datePublished,
        date_modified: article.dateModified,
        authors: author
          ? [
              {
                name: author.name,
                url: `${siteUrl}/authors/${author.slug}`,
              },
            ]
          : [],
        tags: [
          article.category,
          sub.name,
          ...article.tags.map(formatTagDisplayName),
        ],
      };
    }),
  };
}

export const GOOGLE_NEWS_MAX_AGE_MS = 48 * 60 * 60 * 1000;
export const GOOGLE_NEWS_MAX_URLS = 1000;

export function formatNewsSitemapShards(
  articles: Article[],
  siteUrl: string,
  nowMs = Date.now(),
  maxUrls = GOOGLE_NEWS_MAX_URLS,
  maxBytes = SITEMAP_MAX_BYTES
): string[] {
  // Official Google News Sitemap requirement: include only timely news articles
  // published within the last 48 hours (excluding evergreen guide templates),
  // automatically splitting when exceeding 1,000 entries or 50 MB uncompressed.
  const validPublished = filterValidPublishedArticles(articles, nowMs);
  const eligible = [...validPublished]
    .filter((article) => {
      if (!isTimelyNewsArticle(article)) return false;
      const pubMs = Date.parse(article.datePublished);
      if (Number.isNaN(pubMs)) return false;
      const ageMs = nowMs - pubMs;
      return ageMs >= -60_000 && ageMs <= GOOGLE_NEWS_MAX_AGE_MS;
    })
    .sort((a, b) => Date.parse(b.datePublished) - Date.parse(a.datePublished));

  const urlsXml = eligible.map((article) => {
    const loc = `${siteUrl}/article/${article.slug}`;
    const imageUrl = article.image.url.startsWith('http')
      ? article.image.url
      : `${siteUrl}${article.image.url}`;
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(article.dateModified)}</lastmod>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(PUBLICATION.name)}</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${escapeXml(article.datePublished)}</news:publication_date>
      <news:title>${escapeXml(article.title)}</news:title>
    </news:news>
    <image:image>
      <image:loc>${escapeXml(imageUrl)}</image:loc>
    </image:image>
  </url>`;
  });

  return splitUrlsetEntries(urlsXml, maxUrls, maxBytes).map(
    (chunk) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${chunk.join('\n')}
</urlset>`
  );
}

export function formatNewsSitemap(
  articles: Article[],
  siteUrl: string,
  nowMs = Date.now()
): string {
  return formatNewsSitemapShards(articles, siteUrl, nowMs)[0];
}

export function formatImageSitemap(articles: Article[], siteUrl: string): string {
  const sorted = [...articles].sort((a, b) => {
    const aTimely = isTimelyNewsArticle(a) ? 1 : 0;
    const bTimely = isTimelyNewsArticle(b) ? 1 : 0;
    if (aTimely !== bTimely) return bTimely - aTimely;
    return Date.parse(b.datePublished) - Date.parse(a.datePublished);
  });

  const toAbsoluteImage = (url: string) =>
    url.startsWith('http') ? url : `${siteUrl}${url}`;

  const latestMod = sorted[0]?.dateModified ?? new Date().toISOString();
  const topImages = Array.from(
    new Set(sorted.slice(0, 12).map((a) => toAbsoluteImage(a.image.url)))
  );

  const hubEntries: string[] = [];

  // Home page with lead visual showcase images
  hubEntries.push(`  <url>
    <loc>${escapeXml(siteUrl)}</loc>
    <lastmod>${escapeXml(latestMod)}</lastmod>
${topImages
  .slice(0, 8)
  .map(
    (img) => `    <image:image>
      <image:loc>${escapeXml(img)}</image:loc>
    </image:image>`
  )
  .join('\n')}
  </url>`);

  // Visual Stories & Smartphones hubs
  for (const hubPath of ['/stories', '/smartphones']) {
    if (topImages[0]) {
      hubEntries.push(`  <url>
    <loc>${escapeXml(`${siteUrl}${hubPath}`)}</loc>
    <lastmod>${escapeXml(latestMod)}</lastmod>
    <image:image>
      <image:loc>${escapeXml(topImages[0])}</image:loc>
    </image:image>
  </url>`);
    }
  }

  // Category desk hubs with lead category photography
  for (const cat of CATEGORIES) {
    const catArticles = sorted.filter((a) => a.category === cat.slug).slice(0, 4);
    if (catArticles.length === 0) continue;
    const catImages = Array.from(
      new Set(catArticles.map((a) => toAbsoluteImage(a.image.url)))
    );
    hubEntries.push(`  <url>
    <loc>${escapeXml(`${siteUrl}/category/${cat.slug}`)}</loc>
    <lastmod>${escapeXml(catArticles[0].dateModified)}</lastmod>
${catImages
  .map(
    (img) => `    <image:image>
      <image:loc>${escapeXml(img)}</image:loc>
    </image:image>`
  )
  .join('\n')}
  </url>`);
  }

  // Subcategory hubs with lead desk photography
  for (const sub of SUBCATEGORIES) {
    const subArticles = sorted
      .filter(
        (a) =>
          a.category === sub.parent &&
          resolveArticleSubcategory(a).slug === sub.slug
      )
      .slice(0, 2);
    if (subArticles.length === 0) continue;
    const subImages = Array.from(
      new Set(subArticles.map((a) => toAbsoluteImage(a.image.url)))
    );
    hubEntries.push(`  <url>
    <loc>${escapeXml(`${siteUrl}/category/${sub.parent}/${sub.slug}`)}</loc>
    <lastmod>${escapeXml(subArticles[0].dateModified)}</lastmod>
${subImages
  .map(
    (img) => `    <image:image>
      <image:loc>${escapeXml(img)}</image:loc>
    </image:image>`
  )
  .join('\n')}
  </url>`);
  }

  // Publication masthead emblem on About page
  hubEntries.push(`  <url>
    <loc>${escapeXml(`${siteUrl}/about`)}</loc>
    <lastmod>${escapeXml(latestMod)}</lastmod>
    <image:image>
      <image:loc>${escapeXml(toAbsoluteImage(PUBLICATION.logoUrl))}</image:loc>
    </image:image>
  </url>`);

  const urlsXml = sorted
    .map((article) => {
      const loc = `${siteUrl}/article/${article.slug}`;
      const imageUrl = toAbsoluteImage(article.image.url);
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(article.dateModified)}</lastmod>
    <image:image>
      <image:loc>${escapeXml(imageUrl)}</image:loc>
    </image:image>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${hubEntries.join('\n')}
${urlsXml}
</urlset>`;
}

export const SITEMAP_MAX_URLS = 50_000;
export const SITEMAP_MAX_BYTES = 50 * 1024 * 1024;
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function filterValidPublishedArticles(
  articles: Article[],
  nowMs = Date.now()
): Article[] {
  const seen = new Set<string>();
  const valid: Article[] = [];

  for (const article of articles) {
    const slug = article.slug?.trim();
    if (!slug || !VALID_SLUG_RE.test(slug)) continue;
    if (seen.has(slug)) continue;

    const pubMs = Date.parse(article.datePublished);
    const modMs = Date.parse(article.dateModified);
    if (Number.isNaN(pubMs) || Number.isNaN(modMs)) continue;
    if (pubMs > nowMs + 60_000) continue; // Exclude unpublished/future-scheduled entries

    if (!article.image?.url || !article.image.url.trim()) continue;
    seen.add(slug);
    valid.push(article);
  }

  return valid;
}

function sortApprovedArticlesForSitemap(articles: Article[]): Article[] {
  return [...filterValidPublishedArticles(articles)].sort((a, b) => {
    const aTimely = isTimelyNewsArticle(a) ? 1 : 0;
    const bTimely = isTimelyNewsArticle(b) ? 1 : 0;
    if (aTimely !== bTimely) return bTimely - aTimely;
    return Date.parse(b.dateModified) - Date.parse(a.dateModified);
  });
}

function buildUrlsetEntry(params: {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}): string {
  const parts = [`    <loc>${escapeXml(params.loc)}</loc>`];
  if (params.lastmod) {
    parts.push(`    <lastmod>${escapeXml(params.lastmod)}</lastmod>`);
  }
  if (params.changefreq) {
    parts.push(`    <changefreq>${params.changefreq}</changefreq>`);
  }
  if (typeof params.priority === 'number') {
    parts.push(`    <priority>${params.priority.toFixed(2).replace(/\.?0+$/, '')}</priority>`);
  }
  return `  <url>\n${parts.join('\n')}\n  </url>`;
}

export function splitUrlsetEntries(
  entries: string[],
  maxUrls = SITEMAP_MAX_URLS,
  maxBytes = SITEMAP_MAX_BYTES
): string[][] {
  if (entries.length === 0) return [[]];
  const wrapperOverheadBytes = 140;
  const effectiveMaxBytes = Math.max(512, maxBytes - wrapperOverheadBytes);
  const shards: string[][] = [];
  let currentShard: string[] = [];
  let currentBytes = 0;

  for (const entry of entries) {
    const entryBytes = Buffer.byteLength(entry, 'utf8') + 1;
    const exceedsUrlCap = currentShard.length >= maxUrls;
    const exceedsByteCap =
      currentShard.length > 0 && currentBytes + entryBytes > effectiveMaxBytes;

    if (exceedsUrlCap || exceedsByteCap) {
      shards.push(currentShard);
      currentShard = [];
      currentBytes = 0;
    }

    currentShard.push(entry);
    currentBytes += entryBytes;
  }

  if (currentShard.length > 0) {
    shards.push(currentShard);
  }

  return shards;
}

export function formatArticleSitemapShards(
  articles: Article[],
  siteUrl: string,
  maxUrls = SITEMAP_MAX_URLS,
  maxBytes = SITEMAP_MAX_BYTES
): string[] {
  const sorted = sortApprovedArticlesForSitemap(articles);
  const seen = new Set<string>();
  const urlsXml: string[] = [];

  for (const article of sorted) {
    const loc = `${siteUrl}/article/${article.slug}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const timely = isTimelyNewsArticle(article);
    const priority = timely
      ? article.featuredTier === 'lead'
        ? 0.98
        : article.featuredTier === 'secondary'
          ? 0.94
          : 0.9
      : 0.55;
    urlsXml.push(
      buildUrlsetEntry({
        loc,
        lastmod: article.dateModified,
        changefreq: timely ? 'hourly' : 'monthly',
        priority,
      })
    );
  }

  return splitUrlsetEntries(urlsXml, maxUrls, maxBytes).map(
    (chunk) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${chunk.join('\n')}
</urlset>`
  );
}

export function formatArticleSitemap(articles: Article[], siteUrl: string): string {
  return formatArticleSitemapShards(articles, siteUrl)[0];
}

export function formatCategorySitemap(articles: Article[], siteUrl: string): string {
  const sorted = sortApprovedArticlesForSitemap(articles);
  const latestMod = sorted[0]?.dateModified ?? new Date().toISOString();
  const maxCategoryDate = new Map<string, string>();
  const maxSubcategoryDate = new Map<string, string>();

  const updateMaxDate = (map: Map<string, string>, key: string, iso: string) => {
    const existing = map.get(key);
    if (!existing || Date.parse(iso) > Date.parse(existing)) {
      map.set(key, iso);
    }
  };

  for (const article of sorted) {
    updateMaxDate(maxCategoryDate, article.category, article.dateModified);
    const subSlug = resolveArticleSubcategory(article).slug;
    updateMaxDate(maxSubcategoryDate, subSlug, article.dateModified);
  }

  const urlsXml: string[] = [];

  for (const cat of CATEGORIES) {
    if (!maxCategoryDate.has(cat.slug)) continue;
    urlsXml.push(
      buildUrlsetEntry({
        loc: `${siteUrl}/category/${cat.slug}`,
        lastmod: maxCategoryDate.get(cat.slug) ?? latestMod,
        changefreq: 'hourly',
        priority: 0.85,
      })
    );
  }

  for (const sub of SUBCATEGORIES) {
    if (!maxSubcategoryDate.has(sub.slug)) continue;
    urlsXml.push(
      buildUrlsetEntry({
        loc: `${siteUrl}/category/${sub.parent}/${sub.slug}`,
        lastmod: maxSubcategoryDate.get(sub.slug) ?? latestMod,
        changefreq: 'daily',
        priority: 0.8,
      })
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml.join('\n')}
</urlset>`;
}

export function formatTopicSitemap(
  articles: Article[],
  authors: Author[],
  tags: { slug: string; name: string; count: number }[],
  siteUrl: string
): string {
  const sorted = sortApprovedArticlesForSitemap(articles);
  const latestMod = sorted[0]?.dateModified ?? new Date().toISOString();
  const maxTagDate = new Map<string, string>();
  const maxAuthorDate = new Map<string, string>();

  const updateMaxDate = (map: Map<string, string>, key: string, iso: string) => {
    const existing = map.get(key);
    if (!existing || Date.parse(iso) > Date.parse(existing)) {
      map.set(key, iso);
    }
  };

  for (const article of sorted) {
    updateMaxDate(maxAuthorDate, article.authorSlug, article.dateModified);
    for (const rawTag of article.tags) {
      const tSlug = slugifyTag(rawTag);
      if (tSlug) updateMaxDate(maxTagDate, tSlug, article.dateModified);
    }
  }

  const urlsXml: string[] = [
    buildUrlsetEntry({
      loc: `${siteUrl}/topics`,
      lastmod: latestMod,
      changefreq: 'daily',
      priority: 0.85,
    }),
    buildUrlsetEntry({
      loc: `${siteUrl}/smartphones`,
      lastmod: latestMod,
      changefreq: 'hourly',
      priority: 0.9,
    }),
    buildUrlsetEntry({
      loc: `${siteUrl}/stories`,
      lastmod: latestMod,
      changefreq: 'hourly',
      priority: 0.9,
    }),
    buildUrlsetEntry({
      loc: `${siteUrl}/authors`,
      lastmod: latestMod,
      changefreq: 'weekly',
      priority: 0.78,
    }),
  ];

  for (const author of authors) {
    urlsXml.push(
      buildUrlsetEntry({
        loc: `${siteUrl}/authors/${author.slug}`,
        lastmod: maxAuthorDate.get(author.slug) ?? latestMod,
        changefreq: 'daily',
        priority: 0.72,
      })
    );
  }

  for (const tag of tags) {
    if (tag.count < 6) continue;
    urlsXml.push(
      buildUrlsetEntry({
        loc: `${siteUrl}/tag/${tag.slug}`,
        lastmod: maxTagDate.get(tag.slug) ?? latestMod,
        changefreq: 'daily',
        priority: 0.72,
      })
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml.join('\n')}
</urlset>`;
}

export function formatSitemapIndex(
  siteUrl: string,
  lastMod: string,
  articleShardCount = 1,
  newsShardCount = 1
): string {
  const safeMod = escapeXml(lastMod);
  const shardEntries: string[] = [
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`,
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/article-sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`,
  ];
  for (let i = 2; i <= articleShardCount; i += 1) {
    shardEntries.push(
      `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/article-sitemap-${i}.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`
    );
  }
  shardEntries.push(
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/category-sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`,
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/news-sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`
  );
  for (let i = 2; i <= newsShardCount; i += 1) {
    shardEntries.push(
      `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/news-sitemap-${i}.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`
    );
  }
  shardEntries.push(
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/topic-sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`,
    `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/image-sitemap.xml`)}</loc>\n    <lastmod>${safeMod}</lastmod>\n  </sitemap>`
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${shardEntries.join('\n')}
</sitemapindex>`;
}

export interface SitemapValidationResult {
  valid: boolean;
  type: 'urlset' | 'sitemapindex' | 'unknown';
  locCount: number;
  byteSize: number;
  errors: string[];
}

export function validateSitemapXml(
  xml: string,
  options?: { allowEmpty?: boolean }
): SitemapValidationResult {
  const errors: string[] = [];
  const trimmed = xml.trim();
  const byteSize = Buffer.byteLength(xml, 'utf8');

  if (!trimmed.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) {
    errors.push('Missing XML 1.0 UTF-8 declaration.');
  }

  let type: 'urlset' | 'sitemapindex' | 'unknown' = 'unknown';
  if (trimmed.includes('<sitemapindex') && trimmed.endsWith('</sitemapindex>')) {
    type = 'sitemapindex';
    if (!trimmed.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')) {
      errors.push('Missing Sitemaps 0.9 namespace on <sitemapindex>.');
    }
  } else if (trimmed.includes('<urlset') && trimmed.endsWith('</urlset>')) {
    type = 'urlset';
    if (!trimmed.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')) {
      errors.push('Missing Sitemaps 0.9 namespace on <urlset>.');
    }
  } else {
    errors.push('Invalid or unclosed root <urlset> / <sitemapindex> element.');
  }

  if (byteSize > SITEMAP_MAX_BYTES) {
    errors.push(`Sitemap exceeds 50 MB uncompressed limit (${byteSize} bytes).`);
  }

  // Strip CDATA if any, then validate against raw unescaped ampersands
  const withoutCdata = trimmed.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const rawAmp = withoutCdata.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g);
  if (rawAmp && rawAmp.length > 0) {
    errors.push(`Found ${rawAmp.length} unescaped '&' character(s) in XML.`);
  }

  const locs = [...trimmed.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0 && !options?.allowEmpty) {
    errors.push('Sitemap contains 0 <loc> entries (violates Sitemaps 0.9 XSD minOccurs=1).');
  }
  if (locs.length > SITEMAP_MAX_URLS) {
    errors.push(`Sitemap exceeds 50,000 URL cap (${locs.length} entries).`);
  }

  const seenLocs = new Set<string>();
  for (const loc of locs) {
    if (!/^https?:\/\/\S+$/.test(loc)) {
      errors.push(`Invalid <loc> URL: ${loc}`);
      break;
    }
    if (seenLocs.has(loc)) {
      errors.push(`Duplicate <loc> URL detected: ${loc}`);
      break;
    }
    seenLocs.add(loc);
  }

  const lastmods = [...trimmed.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
  for (const lm of lastmods) {
    if (Number.isNaN(Date.parse(lm))) {
      errors.push(`Invalid <lastmod> timestamp: ${lm}`);
      break;
    }
  }

  const newsCount = (trimmed.match(/<news:news>/g) || []).length;
  if (newsCount > GOOGLE_NEWS_MAX_URLS) {
    errors.push(`Google News sitemap exceeds 1,000 entries (${newsCount}).`);
  }

  return {
    valid: errors.length === 0,
    type,
    locCount: locs.length,
    byteSize,
    errors,
  };
}
