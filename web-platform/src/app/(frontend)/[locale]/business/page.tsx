import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { CostCalculator } from '@/components/CostCalculator'
import { LeadForm } from '@/components/LeadForm'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProducts } from '@/lib/payload'

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ kg?: string; type?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return { title: t.nav.business, description: t.business.lede }
}

export default async function BusinessPage({ params, searchParams }: Props) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const { kg, type } = await searchParams
  const t = getDictionary(locale)
  const products = await getProducts(locale)
  const blends = products
    .filter((p) => p.category === 'bar')
    .map((p) => ({ slug: p.slug, name: p.name, pricePerKg: Math.round((p.retailPrice * 1000) / p.netWeightGrams) }))
  const kgDefault = kg && /^\d{1,4}$/.test(kg) ? kg : undefined

  return (
    <>
      <section className="bg-cream relative overflow-hidden">
        <Image src="/brand/brush_yellow_wide.svg" alt="" width={1400} height={420} aria-hidden className="brush-reveal absolute -end-[10%] top-[18%] w-[70%] max-w-none -rotate-6 opacity-90" />
        <div className="wrap relative pt-16 md:pt-28 pb-20 md:pb-28 grid gap-6 max-w-[900px] me-auto">
          <p className="eyebrow text-brown">{t.business.eyebrow}</p>
          <h1 className="display h-xl text-brown">{t.business.title}</h1>
          <p className="lede text-ink/80">{t.business.lede}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a href="#enquiry" className="btn btn-brown">{t.common.bookTasting} <span className="arrow" aria-hidden>→</span></a>
            <a href="#calculator" className="btn btn-ghost">{t.home.cafeCalc}</a>
          </div>
        </div>
      </section>

      <section className="wrap py-20 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {t.business.why.map((w, i) => (
          <div key={w.t} className="grid gap-3 border-t-4 border-brown pt-5" data-reveal={i}>
            <span className="display text-[44px] text-yellow [-webkit-text-stroke:1px_var(--color-brown)] num leading-none">{String(i + 1).padStart(2, '0')}</span>
            <h2 className="display text-[22px]">{w.t}</h2>
            <p className="text-muted">{w.d}</p>
          </div>
        ))}
      </section>

      <section id="calculator" className="bg-panel scroll-mt-24">
        <div className="wrap py-20 md:py-24 grid gap-10">
          <div className="grid gap-3">
            <h2 className="display h-lg text-brown">{t.business.calcTitle}</h2>
            <p className="lede text-muted">{t.business.calcLede}</p>
          </div>
          <CostCalculator locale={locale} blends={blends} t={t.business.calc} iqd={t.common.iqd} />
        </div>
      </section>

      <section className="wrap py-20 md:py-24 grid gap-10">
        <h2 className="display h-lg text-brown">{t.business.segmentsTitle}</h2>
        <ul className="grid md:grid-cols-2 gap-5">
          {t.business.segments.map((s, i) => (
            <li key={s.t} className="rounded-[28px] p-8 grid gap-2 bg-cream" data-reveal={i} style={i === 3 ? { background: 'var(--color-brown)', color: '#fff' } : undefined}>
              <h3 className="display text-[26px]">{s.t}</h3>
              <p className={i === 3 ? 'text-white/75' : 'text-muted'}>{s.d}</p>
            </li>
          ))}
        </ul>
        <div className="rounded-[28px] border-2 border-dashed border-khaki p-8 grid gap-2">
          <h3 className="display text-[24px]">{t.business.wholesaleTitle}</h3>
          <p className="text-muted max-w-[70ch]">{t.business.wholesaleLede}</p>
        </div>
      </section>

      <section id="enquiry" className="bg-cream scroll-mt-24">
        <div className="wrap py-20 md:py-24 grid lg:grid-cols-[1fr_1.6fr] gap-12">
          <div className="grid gap-4 content-start">
            <h2 className="display h-lg text-brown">{t.business.formTitle}</h2>
            <p className="lede text-muted">{t.business.formLede}</p>
            <Image src="/brand/tagline-brown.png" alt="Inconfondibile Eccellenza · Dal 1961" width={608} height={113} className="w-[260px] mt-6" />
          </div>
          <LeadForm locale={locale} t={t.form} defaultKg={kgDefault} defaultType={type} />
        </div>
      </section>
    </>
  )
}
