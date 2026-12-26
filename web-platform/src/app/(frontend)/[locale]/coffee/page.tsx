import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductCard } from '@/components/ProductCard'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getProducts } from '@/lib/payload'
import type { Product } from '@/payload-types'

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return { title: t.coffee.title, description: t.coffee.lede }
}

const ORDER: Product['category'][] = ['bar', 'capsules', 'drinks']
const BAND: Record<Product['category'], string> = { bar: 'var(--color-brown)', capsules: 'var(--color-red)', drinks: 'var(--color-khaki)' }

export default async function CoffeePage({ params }: Params) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const products = await getProducts(locale)

  return (
    <div className="pb-24">
      <header className="wrap pt-16 md:pt-24 pb-10 grid gap-5">
        <p className="eyebrow text-muted flex items-center gap-3"><span className="flag" aria-hidden><i /><i /></span>{t.common.madeInFerrara}</p>
        <h1 className="display h-xl text-brown">{t.coffee.title}</h1>
        <p className="lede text-muted">{t.coffee.lede}</p>
        <nav aria-label={t.coffee.title} className="flex flex-wrap gap-2 pt-4">
          {ORDER.map((c) => (
            <a key={c} href={`#${c}`} className="no-underline px-5 py-2.5 rounded-full border-2 border-line hover:border-brown font-medium">
              {t.coffee.filters[c]}
            </a>
          ))}
        </nav>
      </header>

      {ORDER.map((cat) => {
        const list = products.filter((p) => p.category === cat)
        if (!list.length) return null
        return (
          <section key={cat} id={cat} className="wrap pt-10 grid gap-8 scroll-mt-28" aria-labelledby={`${cat}-h`}>
            <h2 id={`${cat}-h`} className="band max-w-[560px]" style={{ ['--band' as string]: BAND[cat] }}>
              {t.coffee.sections[cat]}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {list.map((p, i) => (
                <ProductCard key={p.id} p={p} locale={locale} t={t} index={i} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
