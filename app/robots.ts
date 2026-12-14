import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/discover';

export const revalidate = 300;

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/admin/', '/api/'],
    },
    sitemap: [
      `${siteUrl}/sitemap.xml`,
      `${siteUrl}/news-sitemap.xml`,
      `${siteUrl}/sitemap-index.xml`,
    ],
  };
}
