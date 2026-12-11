import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AddToCart } from '@/components/cart/AddToCart'
import { Price } from '@/components/Price'
import { ProductCard } from '@/components/ProductCard'
import { SensoryCups } from '@/components/SensoryCups'
import { isLocale, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProduct, getProducts, productImage } from '@/lib/payload'

type Params = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams() {
  const products = await getProducts('en')
  return locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params
  if (!isLocale(locale)) return {}
  const p = await getProduct(slug, locale)
  if (!p) return {}
  const img = productImage(p)
  return {
    title: `${p.name} · ${p.pack}`,
    description: p.tagline || p.description || undefined,
    openGraph: img ? { images: [img.src] } : undefined,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}/coffee/${slug}`])) },
  }
}

export default async function ProductPage({ params }: Params) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const p = await getProduct(slug, locale)
  if (!p) notFound()
  const all = await getProducts(locale)
  const more = all.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4)
  const img = productImage(p)
  const foggy = p.brand === 'foggy-mug'
  const s = p.sensory
  const ratings = s
    ? ([
        [t.product.aroma, s.aroma],
        [t.product.body, s.body],
        [t.product.acidity, s.acidity],
        [t.product.sweetness, s.sweetness],
      ].filter(([, v]) => typeof v === 'number') as [string, number][])
    : []

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    sku: p.code || p.slug,
    brand: { '@type': 'Brand', name: foggy ? 'Foggy Mug' : 'Krifi Caffè' },
    image: img?.src,
    offers: {
      '@type': 'Offer',
      price: p.retailPrice,
      priceCurrency: 'IQD',
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  }

  return (
    <article className="pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className={`relative overflow-hidden ${foggy ? 'bg-fm-black text-white' : 'bg-cream'}`}>
        <div className="wrap grid lg:grid-cols-2 gap-10 items-center pt-10 pb-16 md:py-20">
          <div className="relative aspect-square max-h-[640px] order-1 lg:order-2">
            <div
              aria-hidden
              className="absolute inset-x-[-6%] top-[30%] h-[44%] brush-reveal"
              style={{
                background: foggy ? 'var(--color-fm-pink)' : p.accent || 'var(--color-yellow)',
                WebkitMask: 'url(/brand/brush_yellow_wide.svg) center/100% 100% no-repeat',
                mask: 'url(/brand/brush_yellow_wide.svg) center/100% 100% no-repeat',
                transform: 'rotate(-8deg)',
              }}
            />
            {img ? (
              <Image src={img.src} alt={img.alt} fill priority sizes="(min-width:1024px) 45vw, 90vw" className="bag object-contain p-[8%]" />
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                <div className="grid gap-4 place-items-center">
                  <Image src="/brand/krifi-logo.png" alt="" width={180} height={180} />
                  <span className="eyebrow text-muted">{t.common.photoToCome}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-6 order-2 lg:order-1">
            <Link href={`/${locale}/coffee`} className={`no-underline eyebrow ${foggy ? 'text-fm-pink' : 'text-muted'}`}>← {t.product.back}</Link>
            <h1
              className={foggy ? 'font-[family-name:var(--gotham)] font-extrabold uppercase text-[clamp(44px,6vw,88px)] leading-[0.95] tracking-wide' : 'display h-xl'}
              style={!foggy && p.accent && p.accent !== '#FDE531' ? { color: p.accent } : !foggy ? { color: 'var(--color-brown)' } : undefined}
            >
              {p.name}
            </h1>
            {p.tagline && <p className={`lede ${foggy ? 'text-white/75 font-[family-name:var(--slab)] italic' : 'text-muted'}`}>{p.tagline}</p>}

            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              {p.code && (
                <div>
                  <dt className="eyebrow opacity-60">{t.product.code}</dt>
                  <dd className="num font-bold text-[20px]">{p.code}</dd>
                </div>
              )}
              <div>
                <dt className="eyebrow opacity-60">{t.product.netWeight}</dt>
                <dd className="font-bold text-[20px]">{p.pack}</dd>
              </div>
              {p.composition && (
                <div>
                  <dt className="eyebrow opacity-60">{t.product.composition}</dt>
                  <dd className="font-bold text-[20px]">{p.composition}</dd>
                </div>
              )}
            </dl>

            <div className={`flex flex-wrap items-center gap-6 pt-6 border-t ${foggy ? 'border-white/15' : 'border-brown/15'}`}>
              <Price amount={p.retailPrice} locale={locale} unit={t.common.iqd} className="text-[38px]" />
              <AddToCart
                slug={p.slug}
                withQuantity
                quantityLabel={t.product.quantity}
                label={p.inStock ? t.common.addToCart : t.common.outOfStock}
                addedLabel={t.common.added}
                disabled={!p.inStock}
                className={`btn ${foggy ? 'btn-yellow' : 'btn-brown'}`}
              />
            </div>
            <p className={`text-[14px] ${foggy ? 'text-white/60' : 'text-muted'}`}>{t.product.delivery}</p>
            <Link href={`/${locale}/business#enquiry`} className={`text-[15px] font-semibold underline underline-offset-4 decoration-2 ${foggy ? 'decoration-fm-pink' : 'decoration-yellow'}`}>
              {t.common.tradePrices}
            </Link>
          </div>
        </div>
      </section>

      <section className="wrap py-16 grid lg:grid-cols-[1.3fr_1fr] gap-12">
        <div className="grid gap-6 content-start">
          {p.description && <p className="text-[clamp(20px,2vw,26px)] leading-relaxed font-[family-name:var(--serif)] max-w-[40ch]" data-reveal>{p.description}</p>}
          {p.story && <p className="text-muted max-w-[56ch]" data-reveal="1">{p.story}</p>}
          {p.bestFor && (
            <p className="flex gap-3 items-baseline" data-reveal="2">
              <span className="eyebrow text-muted shrink-0">{t.product.bestFor}</span>
              <span className="font-semibold">{p.bestFor}</span>
            </p>
          )}
        </div>
        {ratings.length > 0 && (
          <div className="rounded-[28px] bg-panel p-8 grid gap-6 content-start" data-reveal="1">
            <h2 className="eyebrow">{t.product.sensory}</h2>
            {ratings.map(([label, v], i) => (
              <SensoryCups key={label} label={label} value={v} index={i} />
            ))}
          </div>
        )}
      </section>

      {more.length > 0 && (
        <section className="wrap grid gap-8 pt-8">
          <h2 className="display h-md text-brown">{t.product.more}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {more.map((x, i) => (
              <ProductCard key={x.id} p={x} locale={locale} t={t} index={i} />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
