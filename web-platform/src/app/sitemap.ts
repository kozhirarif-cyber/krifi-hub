import type { MetadataRoute } from 'next'
import { locales } from '@/i18n/config'
import { getProducts } from '@/lib/payload'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const products = await getProducts('en')
  const paths = ['', '/coffee', '/business', '/story', '/foggy-mug', '/contact', ...products.map((p) => `/coffee/${p.slug}`)]
  return paths.map((path) => ({
    url: `${site}/en${path}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${site}/${l}${path}`])) },
  }))
}
