import type { MetadataRoute } from 'next'

/** Test version: block crawlers until launch. Switch `disallow` to '/admin' at launch. */
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  return { rules: { userAgent: '*', disallow: '/' }, sitemap: `${site}/sitemap.xml` }
}
