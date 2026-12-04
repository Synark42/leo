import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3000';
  return [
    { url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/#journeys`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/#events`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/#journal`, changeFrequency: 'weekly', priority: 0.7 },
  ];
}
