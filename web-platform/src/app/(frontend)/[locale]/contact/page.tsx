import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getSettings } from '@/lib/payload'
import { whatsappLink } from '@/lib/whatsapp'

type Params = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return { title: t.contact.title, description: t.contact.lede }
}

export default async function ContactPage({ params }: Params) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const s = await getSettings(locale)
  const cities = [
    { key: 'erbil' as const, name: t.form.cities.erbil, c: s.erbil },
    { key: 'sulaymaniyah' as const, name: t.form.cities.sulaymaniyah, c: s.sulaymaniyah },
  ]

  return (
    <div className="pb-24">
      <header className="wrap pt-16 md:pt-24 pb-12 grid gap-5">
        <h1 className="display h-xl text-brown">{t.contact.title}</h1>
        <p className="lede text-muted">{t.contact.lede}</p>
        {!s.contactsConfirmed && <p role="note" className="rounded-xl bg-yellow/60 p-4 font-medium max-w-[70ch]">{t.contact.notConfirmed}</p>}
      </header>
      <section className="wrap grid md:grid-cols-2 gap-6">
        {cities.map(({ key, name, c }) => {
          const wa = whatsappLink(c?.whatsapp, locale === 'ckb' ? 'سڵاو، پرسیارێکم هەیە دەربارەی قاوەی کریفی.' : 'Hello, I have a question about Krifi coffee.')
          return (
            <article key={key} className="rounded-[28px] bg-cream p-8 md:p-10 grid gap-6 content-start">
              <h2 className="display h-md">{name}</h2>
              <dl className="grid gap-4">
                {c?.address && (
                  <div><dt className="eyebrow text-muted">{t.contact.address}</dt><dd className="text-[18px] whitespace-pre-line">{c.address}</dd></div>
                )}
                {c?.phone && (
                  <div><dt className="eyebrow text-muted">{t.contact.phone}</dt><dd className="text-[18px] num" dir="ltr" style={{ textAlign: 'start' }}><a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a></dd></div>
                )}
                {c?.hours && (
                  <div><dt className="eyebrow text-muted">{t.contact.hours}</dt><dd className="text-[18px]">{c.hours}</dd></div>
                )}
              </dl>
              <div className="flex flex-wrap gap-3">
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-brown">{t.common.whatsapp}</a>}
                {c?.mapUrl && <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">{t.contact.map}</a>}
              </div>
            </article>
          )
        })}
      </section>
      <section className="wrap pt-12">
        <Link href={`/${locale}/business#enquiry`} className="btn btn-yellow">{t.common.bookTasting} <span className="arrow" aria-hidden>→</span></Link>
      </section>
    </div>
  )
}
