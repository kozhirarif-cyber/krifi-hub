import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getSettings } from '@/lib/payload'
import { whatsappLink } from '@/lib/whatsapp'

/** Confirmation page. Shows only the reference from the URL, never order details, so it can't leak data. */
export default async function OrderDone({ params }: { params: Promise<{ locale: string; ref: string }> }) {
  const { locale, ref } = await params
  if (!isLocale(locale) || !/^KR-[2-9A-HJ-NP-Z]{6}$/.test(ref)) notFound()
  const t = getDictionary(locale)
  const s = await getSettings(locale)
  // WhatsApp confirmation (decision 3A). Erbil has no number yet, so fall back to whichever city has one.
  const wa = whatsappLink(s.sulaymaniyah?.whatsapp || s.erbil?.whatsapp, `${t.order.waText} ${ref}`)
  return (
    <section className="wrap py-24 md:py-32 grid gap-6 place-items-center text-center">
      <Image src="/brand/krifi-logo.png" alt="" width={120} height={120} className="animate-[spin_30s_linear_infinite]" />
      <h1 className="display h-lg text-brown max-w-[18ch]">{t.order.title}</h1>
      <p className="eyebrow text-muted">{t.order.ref}</p>
      <p className="display text-[40px] num tracking-wider bg-yellow px-6 py-2 rounded-xl" dir="ltr">{ref}</p>
      <p className="lede text-muted">{t.order.next}</p>
      <p className="text-muted">{t.order.keep}</p>
      <div className="flex flex-wrap gap-3 justify-center mt-4">
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-yellow">
            {t.order.whatsapp}
          </a>
        )}
        <Link href={`/${locale}/coffee`} className="btn btn-ghost">{t.order.shopMore}</Link>
      </div>
    </section>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  return { title: isLocale(locale) ? getDictionary(locale).order.ref : 'Order', robots: { index: false } }
}
