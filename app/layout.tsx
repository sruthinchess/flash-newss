import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PUBLICATION } from '@/lib/news-data';
import {
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  getSiteUrl,
} from '@/lib/discover';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ReadingListProvider } from '@/components/ReadingListProvider';
import { SiteShell } from '@/components/SiteShell';
import { BackToTopButton } from '@/components/BackToTopButton';
import { AdSenseScript } from '@/components/AdSenseScript';
import { CookieConsentNotice } from '@/components/CookieConsentNotice';

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0F17' },
  ],
};

const DEFAULT_SEO_TITLE = 'Flash Newss – Breaking Tech, Movies, AI & Global News';
const DEFAULT_SEO_DESCRIPTION =
  'Read original, human-reported technology, movies, box office, AI, gaming, India, and global news on Flash Newss with verified daily guides.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: DEFAULT_SEO_TITLE,
    template: `%s — ${PUBLICATION.name}`,
  },
  description: DEFAULT_SEO_DESCRIPTION,
  applicationName: PUBLICATION.name,
  publisher: PUBLICATION.legalName,
  creator: PUBLICATION.legalName,
  category: 'news',
  keywords: [
    'Flash Newss',
    'breaking news',
    'trending news',
    'Google Discover news',
    'movies news',
    'Indian cinema and box office',
    'technology news',
    'artificial intelligence',
    'business and markets',
    'world news',
    'India news',
    'Telangana news',
    'Hyderabad technology',
    'sports and cricket',
    'entertainment and cinema',
    'gaming news',
    'science and space',
  ],
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/images/flash-newss-icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  alternates: {
    canonical: '/',
    languages: {
      en: '/',
      'en-US': '/',
      'x-default': '/',
    },
    types: {
      'application/rss+xml': [{ url: '/feed.xml', title: `${PUBLICATION.name} RSS 2.0 Feed` }],
      'application/atom+xml': [{ url: '/atom.xml', title: `${PUBLICATION.name} Atom Feed` }],
      'application/feed+json': [{ url: '/feed.json', title: `${PUBLICATION.name} JSON Feed` }],
    },
  },
  verification: {
    google: [
      'nL0of1jyPDJd-NbHqhzlPL97FshSe6FrmnIy2_KOAuE',
      'XxOk-HJ1yyVLcf5wp4U-Yl6ow22THrIOoRYJA2QqAds',
    ],
    ...(process.env.BING_SITE_VERIFICATION?.trim()
      ? {
          other: {
            'msvalidate.01': process.env.BING_SITE_VERIFICATION.trim(),
          },
        }
      : {}),
  },
  robots: {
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
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: PUBLICATION.name,
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    images: [
      {
        url: '/images/real-telegram-news-feed-v2.jpg',
        type: 'image/jpeg',
        width: 1376,
        height: 768,
        alt: 'Flash Newss — Breaking Tech, Movies, AI, India & Global News',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_SEO_TITLE,
    description: DEFAULT_SEO_DESCRIPTION,
    images: [
      {
        url: '/images/real-telegram-news-feed-v2.jpg',
        alt: 'Flash Newss — Breaking Tech, Movies, AI, India & Global News',
        width: 1376,
        height: 768,
      },
    ],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('flash_newss_theme_v1');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

const CONSENT_MODE_INIT_SCRIPT = `(function(){try{window.dataLayer=window.dataLayer||[];function gtag(){window.dataLayer.push(arguments);}window.gtag=window.gtag||gtag;gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});gtag('set','ads_data_redaction',true);var raw=localStorage.getItem('flash_newss_ad_consent_v2');if(raw){var prefs=JSON.parse(raw);var adGrant=prefs&&prefs.advertising?'granted':'denied';var anGrant=prefs&&prefs.analytics?'granted':'denied';gtag('consent','update',{ad_storage:adGrant,ad_user_data:adGrant,ad_personalization:adGrant,analytics_storage:anGrant});}else{var legacy=localStorage.getItem('flash_newss_ad_consent_v1');if(legacy==='accepted'){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});}}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const organizationSchema = buildOrganizationJsonLd(siteUrl);
  const webSiteSchema = buildWebSiteJsonLd(siteUrl);

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head suppressHydrationWarning>
        <meta
          name="google-adsense-account"
          content="ca-pub-8935639481468155"
        />
        <meta
          name="googlebot-news"
          content="index, follow, max-image-preview:large"
        />
        <link rel="hub" href="https://pubsubhubbub.appspot.com/" />
        <link
          rel="sitemap"
          type="application/xml"
          title="Sitemap Index"
          href="/sitemap-index.xml"
        />
        <link
          rel="sitemap"
          type="application/xml"
          title="Sitemap"
          href="/sitemap.xml"
        />
        <link
          rel="sitemap"
          type="application/xml"
          title="Google News Sitemap"
          href="/news-sitemap.xml"
        />
        <link
          rel="sitemap"
          type="application/xml"
          title="Discover Image Sitemap"
          href="/image-sitemap.xml"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Discovery"
          href="/llms.txt"
        />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Full Corpus"
          href="/llms-full.txt"
        />
        <link
          rel="alternate"
          type="application/json"
          title="AI Knowledge Feed"
          href="/api/ai-feed"
        />
        <script dangerouslySetInnerHTML={{ __html: CONSENT_MODE_INIT_SCRIPT }} />
      </head>
      <body
        className="min-h-screen bg-white text-slate-900 antialiased selection:bg-[#C8102E]/15 selection:text-slate-950 dark:bg-[#0B0F17] dark:text-slate-100 dark:selection:bg-[#EF4444]/30 dark:selection:text-white"
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-slate-950 focus:px-4 focus:py-2.5 focus:text-xs focus:font-bold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }}
        />
        <ThemeProvider>
          <ReadingListProvider>
            <SiteShell>{children}</SiteShell>
            <BackToTopButton />
            <AdSenseScript />
            <CookieConsentNotice />
          </ReadingListProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
