import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CartView } from '@/components/cart/CartView'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProducts, getZones, productImage } from '@/lib/payload'

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  return { title: getDictionary(locale).cart.title }
}

export default async function CartPage({ params }: Params) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const [products, zones] = await Promise.all([getProducts(locale), getZones(locale)])
  return (
    <div className="wrap pt-16 md:pt-20 pb-24 grid gap-10">
      <h1 className="display h-lg text-brown">{t.cart.title}</h1>
      <CartView
        locale={locale}
        t={t.cart}
        iqd={t.common.iqd}
        products={products.map((p) => ({ slug: p.slug, name: p.name, pack: p.pack, price: p.retailPrice, image: productImage(p)?.src ?? null, inStock: !!p.inStock }))}
        zones={zones.map((z) => ({ city: z.city, label: z.label, fee: z.fee, days: z.days }))}
      />
    </div>
  )
}
