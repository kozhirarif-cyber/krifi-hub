import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BlendFinder } from '@/components/BlendFinder'
import { BrushDivider } from '@/components/BrushDivider'
import { Hero } from '@/components/Hero'
import { ProductCard } from '@/components/ProductCard'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProducts, productImage } from '@/lib/payload'

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const products = await getProducts(locale)
  const blends = products.filter((p) => p.category === 'bar')

  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Krifi Caffè Iraq',
    description: t.footer.tagline,
    logo: '/brand/krifi-logo.png',
    brand: [{ '@type': 'Brand', name: 'Krifi Caffè' }, { '@type': 'Brand', name: 'Foggy Mug' }],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />
      <Hero
        locale={locale}
        eyebrow={t.home.eyebrow}
        title={t.home.title}
        lede={t.home.lede}
        ctaShop={t.home.ctaShop}
        ctaBusiness={t.home.ctaBusiness}
        scroll={t.home.scroll}
      />
      <BrushDivider />

      {/* Bar blends */}
      <section className="wrap py-16 md:py-24 grid gap-12">
        <div className="grid md:grid-cols-[1fr_auto] gap-6 items-end">
          <div className="grid gap-4">
            <p className="eyebrow text-muted" data-reveal>{t.coffee.sections.bar}</p>
            <h2 className="display h-lg text-brown" data-reveal="1">{t.home.blendsTitle}</h2>
            <p className="lede text-muted" data-reveal="2">{t.home.blendsLede}</p>
          </div>
          <Link href={`/${locale}/coffee`} className="btn btn-ghost" data-reveal="3">
            {t.nav.coffee} <span className="arrow" aria-hidden>→</span>
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {blends.map((p, i) => (
            <ProductCard key={p.id} p={p} locale={locale} t={t} index={i} />
          ))}
        </div>
      </section>

      {/* Facts */}
      <section className="bg-brown text-white relative overflow-hidden">
        <Image src="/brand/krifi-logo.png" alt="" width={960} height={960} aria-hidden className="absolute -end-40 -top-40 w-[620px] opacity-[0.06] animate-[spin_120s_linear_infinite]" />
        <div className="wrap py-20 md:py-28 grid gap-14 relative">
          <h2 className="display h-lg max-w-[16ch]" data-reveal>{t.home.factsTitle}</h2>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
            {t.home.facts.map((f, i) => (
              <div key={f.l} className="grid gap-2 border-t border-white/20 pt-5" data-reveal={i}>
                <dt className="order-2 text-white/75 max-w-[22ch]">{f.l}</dt>
                <dd className="order-1 display text-yellow text-[clamp(44px,5vw,76px)] leading-none num">
                  {f.n}
                  {'u' in f && f.u ? <span className="text-[0.38em] ms-2 text-white/80">{f.u}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* For cafés */}
      <section className="bg-espresso text-white relative overflow-hidden isolate">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_85%_50%,rgba(160,72,34,.45),transparent_70%)]" />
        <div className="wrap py-24 md:py-32 grid lg:grid-cols-[1.2fr_1fr] gap-12 items-center">
          <div className="grid gap-6">
            <p className="eyebrow text-yellow" data-reveal>{t.business.eyebrow}</p>
            <h2 className="display h-lg" data-reveal="1">{t.home.cafeTitle}</h2>
            <p className="lede text-white/75" data-reveal="2">{t.home.cafeLede}</p>
            <div className="flex flex-wrap gap-3" data-reveal="3">
              <Link href={`/${locale}/business#enquiry`} className="btn btn-yellow">{t.home.cafeCta} <span className="arrow" aria-hidden>→</span></Link>
              <Link href={`/${locale}/business#calculator`} className="btn btn-ghost-light">{t.home.cafeCalc}</Link>
            </div>
          </div>
          <ul className="grid gap-4" data-reveal="2">
            {t.business.why.slice(0, 3).map((w, i) => (
              <li key={w.t} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 grid grid-cols-[auto_1fr] gap-4 backdrop-blur-sm">
                <span className="display text-yellow text-[28px] num leading-none">{i + 1}</span>
                <span>
                  <strong className="block text-[18px]">{w.t}</strong>
                  <span className="text-white/65 text-[15px]">{w.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Blend finder */}
      <section className="wrap py-20 md:py-28 grid gap-10">
        <div className="grid gap-3">
          <h2 className="display h-lg text-brown" data-reveal>{t.home.finderTitle}</h2>
          <p className="lede text-muted" data-reveal="1">{t.home.finderLede}</p>
        </div>
        <BlendFinder
          locale={locale}
          t={t.finder}
          viewLabel={t.common.viewProduct}
          products={products.map((p) => ({ slug: p.slug, name: p.name, tagline: p.tagline, image: productImage(p)?.src ?? null }))}
        />
      </section>

      {/* Foggy Mug */}
      <section className="bg-fm-black text-white relative overflow-hidden isolate">
        <Image src="/brand/foggymug-gryphon.jpg" alt="" width={1200} height={709} aria-hidden className="absolute -start-24 bottom-0 w-[760px] max-w-none opacity-30 -z-10" />
        <div className="wrap py-24 md:py-32 grid md:grid-cols-[1fr_auto] gap-10 items-center">
          <div className="grid gap-6 max-w-[620px] md:ms-auto md:order-2">
            <Image src="/brand/foggymug-logo.png" alt="Foggy Mug" width={900} height={550} className="w-[260px]" data-reveal />
            <p className="font-[family-name:var(--gotham)] font-extrabold uppercase tracking-[0.12em] text-fm-pink text-[22px]" data-reveal="1">{t.foggy.slogan}</p>
            <p className="lede text-white/75 font-[family-name:var(--slab)] italic" data-reveal="2">{t.home.foggyLede}</p>
            <Link href={`/${locale}/foggy-mug`} className="btn btn-yellow justify-self-start" data-reveal="3">{t.home.foggyCta} <span className="arrow" aria-hidden>→</span></Link>
          </div>
          <Image src="/products/the-bike.png" alt="The Bike, Foggy Mug" width={600} height={917} className="w-[220px] md:w-[300px] drop-shadow-[0_50px_60px_rgba(239,65,54,.25)] md:order-1" data-reveal="2" />
        </div>
      </section>
    </>
  )
}
