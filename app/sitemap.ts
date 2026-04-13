import { MetadataRoute } from 'next';
import { HOTELS } from '@/lib/hotels-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://southernsuites.com';

  const hotelPages = HOTELS.map((hotel) => ({
    url: `${baseUrl}/hotels/${hotel.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  const bookingPages = HOTELS.map((hotel) => ({
    url: `${baseUrl}/booking/${hotel.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 1.0 },
    ...hotelPages,
    ...bookingPages,
  ];
}
