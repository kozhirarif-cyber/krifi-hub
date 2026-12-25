import Image from 'next/image'
import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { productImage } from '@/lib/payload'
import type { Product } from '@/payload-types'
import { AddToCart } from './cart/AddToCart'
import { Price } from './Price'

const SECTION_COLOR: Record<Product['category'], string> = {
  bar: 'var(--color-brown)',
  capsules: 'var(--color-red)',
  drinks: 'var(--color-khaki)',
}

export function ProductCard({ p, locale, t, index = 0 }: { p: Product; locale: Locale; t: Dictionary; index?: number }) {
  const img = productImage(p)
  const foggy = p.brand === 'foggy-mug'
  const accent = p.accent || SECTION_COLOR[p.category]
  return (
    <article
      data-reveal={index}
      className={`card-lift group relative grid grid-rows-[auto_1fr] rounded-[28px] overflow-hidden ${foggy ? 'bg-fm-black text-white' : 'bg-cream text-ink'}`}
    >
      <Link href={`/${locale}/coffee/${p.slug}`} className="no-underline block relative aspect-[4/5] overflow-hidden" aria-label={p.name}>
        <div
          aria-hidden="true"
          className="absolute inset-x-[-10%] top-[34%] h-[38%] opacity-90"
          style={{
            background: foggy ? 'var(--color-fm-pink)' : accent,
            WebkitMask: 'url(/brand/brush_yellow_wide.svg) center/100% 100% no-repeat',
            mask: 'url(/brand/brush_yellow_wide.svg) center/100% 100% no-repeat',
            transform: 'rotate(-8deg)',
          }}
        />
        {img ? (
          <Image src={img.src} alt={img.alt} fill sizes="(min-width:1024px) 22vw, (min-width:640px) 45vw, 90vw" className="bag object-contain p-[12%]" />
        ) : (
          <div className="absolute inset-0 grid place-items-center p-8 text-center">
            <div className="grid gap-3 place-items-center">
              <Image src="/brand/krifi-logo.png" alt="" width={96} height={96} className="opacity-90" />
              <span className="eyebrow text-muted">{t.common.photoToCome}</span>
            </div>
          </div>
        )}
        {p.code && <span className="absolute top-4 start-4 eyebrow num opacity-70">{p.code}</span>}
      </Link>
      <div className="p-6 pt-2 grid gap-3 content-between">
        <div className="grid gap-1.5">
          <span className={`eyebrow ${foggy ? 'text-fm-pink' : 'text-muted'}`}>{foggy ? 'Foggy Mug' : p.pack}</span>
          <h3 className={`text-[24px] leading-tight ${foggy ? 'font-[family-name:var(--gotham)] font-extrabold uppercase tracking-wide' : 'display'}`}>
            <Link href={`/${locale}/coffee/${p.slug}`} className="no-underline">
              {p.name}
            </Link>
          </h3>
          {p.tagline && <p className={`text-[15px] ${foggy ? 'text-white/70' : 'text-muted'}`}>{p.tagline}</p>}
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
          <Price amount={p.retailPrice} locale={locale} unit={t.common.iqd} className="text-[22px]" />
          <AddToCart
            slug={p.slug}
            label={p.inStock ? t.common.addToCart : t.common.outOfStock}
            addedLabel={t.common.added}
            disabled={!p.inStock}
            className={`btn ${foggy ? 'btn-yellow' : 'btn-brown'} min-h-[44px] px-5 text-[15px]`}
          />
        </div>
      </div>
    </article>
  )
}
