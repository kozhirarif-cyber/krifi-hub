import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { RoastStory } from '@/components/RoastStory'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return { title: t.nav.story, description: t.story.lede }
}

export default async function StoryPage({ params }: Params) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  return (
    <>
      <section className="bg-espresso text-white relative overflow-hidden isolate">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(80%_70%_at_70%_60%,rgba(160,72,34,.5),transparent_70%)]" />
        <div className="wrap pt-[160px] pb-24 md:pb-32 grid gap-7 max-w-[1000px] me-auto">
          <p className="eyebrow text-yellow flex items-center gap-3"><span className="flag" aria-hidden><i /><i /></span>{t.story.eyebrow} · {t.common.since}</p>
          <h1 className="display h-xl">{t.story.title}</h1>
          <p className="lede text-white/75">{t.story.lede}</p>
        </div>
      </section>
      <RoastStory steps={t.story.steps} />
      <section className="wrap py-20 md:py-28 grid gap-12">
        <h2 className="display h-lg text-brown">{t.story.valuesTitle}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {t.story.values.map((v, i) => (
            <div key={v.t} className="grid gap-3 border-t-4 border-yellow pt-5" data-reveal={i}>
              <h3 className="display text-[24px]">{v.t}</h3>
              <p className="text-muted">{v.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-yellow">
        <div className="wrap py-20 grid md:grid-cols-[auto_1fr] gap-10 items-center">
          <Image src="/brand/krifi-logo.png" alt="Krifi Caffè" width={200} height={200} className="w-[160px]" />
          <div className="grid gap-3">
            <h2 className="display h-md text-brown">{t.story.iraqTitle}</h2>
            <p className="lede">{t.story.iraqText}</p>
          </div>
        </div>
      </section>
    </>
  )
}
