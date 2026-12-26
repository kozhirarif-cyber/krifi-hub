import Image from 'next/image'
import Link from 'next/link'
import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { getSettings } from '@/lib/payload'

export async function SiteFooter({ locale, t }: { locale: Locale; t: Dictionary }) {
  const s = await getSettings(locale)
  return (
    <footer className="bg-espresso text-white/80 relative overflow-hidden">
      <div className="wrap py-20 grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] relative">
        <div className="grid gap-5 content-start">
          <Image src="/brand/krifi-logo.png" alt="Krifi Caffè" width={88} height={88} />
          <p className="max-w-[34ch]">{t.footer.tagline}</p>
          <Image src="/brand/tagline-white.png" alt="Inconfondibile Eccellenza · Dal 1961" width={608} height={113} className="w-[220px] opacity-80" />
        </div>
        <div>
          <h2 className="eyebrow text-white/50 mb-4">Krifi</h2>
          <ul className="grid gap-2">
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/coffee`}>{t.nav.coffee}</Link></li>
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/business`}>{t.nav.business}</Link></li>
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/story`}>{t.nav.story}</Link></li>
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/foggy-mug`}>{t.nav.foggy}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-white/50 mb-4">{t.nav.contact}</h2>
          <ul className="grid gap-2 num">
            {s.sulaymaniyah?.phone && <li dir="ltr" className="text-start">{s.sulaymaniyah.phone}</li>}
            {s.erbil?.phone && <li dir="ltr" className="text-start">{s.erbil.phone}</li>}
            {s.email && <li>{s.email}</li>}
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/contact`}>{t.contact.title}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-white/50 mb-4">{t.footer.legal}</h2>
          <ul className="grid gap-2">
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/legal/terms`}>{t.footer.terms}</Link></li>
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/legal/privacy`}>{t.footer.privacy}</Link></li>
            <li><Link className="no-underline hover:text-yellow" href={`/${locale}/legal/delivery`}>{t.footer.delivery}</Link></li>
          </ul>
        </div>
      </div>
      <div className="wrap pb-10 flex flex-wrap items-center justify-between gap-4 text-[13px] text-white/45 relative">
        <span className="flex items-center gap-3"><span className="flag" aria-hidden="true"><i /><i /></span>{t.common.madeInFerrara}</span>
        <span>{t.footer.rights}</span>
      </div>
    </footer>
  )
}
