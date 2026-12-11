import type { Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { HeaderShell } from './HeaderShell'

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const links = [
    { href: `/${locale}/coffee`, label: t.nav.coffee },
    { href: `/${locale}/business`, label: t.nav.business },
    { href: `/${locale}/story`, label: t.nav.story },
    { href: `/${locale}/foggy-mug`, label: t.nav.foggy },
    { href: `/${locale}/contact`, label: t.nav.contact },
  ]
  return (
    <HeaderShell
      locale={locale}
      links={links}
      labels={{ cart: t.nav.cart, menu: t.nav.menu, close: t.nav.close, banner: t.testBanner, home: t.meta.siteName }}
    />
  )
}
