import 'server-only'
import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import type { DeliveryZone, Product, SiteSetting } from '@/payload-types'

export const payloadClient = () => getPayload({ config })

export const getProducts = cache(async (locale: Locale): Promise<Product[]> => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'products',
    locale,
    sort: 'sortOrder',
    limit: 100,
    depth: 1,
    // Public read: field access strips trade prices for anonymous visitors.
    overrideAccess: false,
  })
  return res.docs
})

export const getProduct = cache(async (slug: string, locale: Locale): Promise<Product | null> => {
  const products = await getProducts(locale)
  return products.find((p) => p.slug === slug) ?? null
})

export const getZones = cache(async (locale: Locale): Promise<DeliveryZone[]> => {
  const payload = await payloadClient()
  const res = await payload.find({ collection: 'delivery-zones', locale, where: { active: { equals: true } }, limit: 20 })
  return res.docs
})

export const getSettings = cache(async (locale: Locale): Promise<SiteSetting> => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'site-settings', locale })
})

export function productImage(p: Product): { src: string; alt: string } | null {
  if (p.photo && typeof p.photo === 'object' && p.photo.url) return { src: p.photo.url, alt: p.photo.alt ?? p.name }
  if (p.imagePath) return { src: p.imagePath, alt: p.name }
  return null
}
