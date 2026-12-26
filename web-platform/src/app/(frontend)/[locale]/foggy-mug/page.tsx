import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { AddToCart } from '@/components/cart/AddToCart'
import { Price } from '@/components/Price'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProduct } from '@/lib/payload'

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return { title: 'Foggy Mug', description: t.foggy.lede }
}

/** Foggy Mug section in its own identity: black pages, pink and red, Gotham caps, Caecilia italic. */
export default async function FoggyPage({ params }: Params) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const bike = await getProduct('the-bike', locale)
  const specs = [
    [t.foggy.specs.blend, t.foggy.specs.blendV],
    [t.foggy.specs.origins, t.foggy.specs.originsV],
    [t.foggy.specs.for, t.foggy.specs.forV],
  ]
  return (
    <div className="bg-fm-black text-white">
      <section className="relative overflow-hidden isolate min-h-[92svh] grid items-end">
        <Image src="/brand/foggymug-gryphon.jpg" alt="" fill priority aria-hidden className="object-cover opacity-40 -z-10" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-fm-black via-fm-black/40 to-transparent" />
        <div className="wrap pt-[160px] pb-20 grid gap-7">
          <Image src="/brand/foggymug-logo.png" alt="Foggy Mug" width={900} height={550} priority className="w-[min(480px,80vw)]" />
          <p className="font-[family-name:var(--gotham)] uppercase tracking-[0.3em] text-fm-pink text-[13px] font-bold">— {t.foggy.title} —</p>
          <p className="lede text-white/80 font-[family-name:var(--slab)] italic">{t.foggy.lede}</p>
        </div>
      </section>

      <section className="border-t border-white/15">
        <div className="wrap py-20 md:py-28 grid lg:grid-cols-[1fr_1.1fr_auto] gap-12 items-center">
          <div className="relative aspect-[3/4] max-h-[620px]">
            <Image src="/products/the-bike.png" alt="The Bike, Foggy Mug 1 kg" fill sizes="(min-width:1024px) 30vw, 80vw" className="object-contain drop-shadow-[0_60px_60px_rgba(239,65,54,.25)]" />
          </div>
          <div className="grid gap-6">
            <p className="font-[family-name:var(--gotham)] text-fm-pink uppercase tracking-[0.2em] text-[12px] font-bold">Linea Bar · Blends for coffee bar</p>
            <p className="font-[family-name:var(--slab)] italic text-[clamp(20px,2vw,26px)] leading-relaxed text-white/85 max-w-[38ch]">{t.foggy.bikeStory}</p>
            <dl className="grid gap-3">
              {specs.map(([k, v]) => (
                <div key={k} className="flex gap-2 flex-wrap">
                  <dt className="text-fm-pink font-[family-name:var(--slab)] font-bold">{k} /</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {bike && (
              <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-white/15">
                <Price amount={bike.retailPrice} locale={locale} unit={t.common.iqd} className="text-[34px] text-fm-pink" />
                <AddToCart slug={bike.slug} withQuantity quantityLabel={t.product.quantity} label={t.common.addToCart} addedLabel={t.common.added} className="btn btn-yellow" />
              </div>
            )}
          </div>
          <h2 className="hidden lg:block font-[family-name:var(--gotham)] font-extrabold uppercase text-[120px] leading-none tracking-wide [writing-mode:vertical-rl] rotate-180 text-white/90">
            {t.foggy.bikeTitle}
          </h2>
        </div>
      </section>

      <section className="bg-fm-pink text-fm-black">
        <p className="wrap py-14 font-[family-name:var(--gotham)] font-extrabold uppercase text-[clamp(28px,5vw,64px)] leading-none tracking-wide text-center">{t.foggy.slogan}</p>
      </section>
    </div>
  )
}
