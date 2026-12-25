import type { Metadata, Viewport } from 'next'
import { Libre_Caslon_Text, Montserrat, Public_Sans, Roboto_Slab, Vazirmatn } from 'next/font/google'
import { notFound } from 'next/navigation'
import { CartProvider } from '@/components/cart/CartProvider'
import { Motion } from '@/components/Motion'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { isLocale, localeMeta, locales } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import '../globals.css'

const caslon = Libre_Caslon_Text({ subsets: ['latin'], weight: ['400', '700'], style: ['normal', 'italic'], variable: '--font-caslon', display: 'swap' })
const publicSans = Public_Sans({ subsets: ['latin'], variable: '--font-public', display: 'swap' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--font-montserrat', display: 'swap' })
const slab = Roboto_Slab({ subsets: ['latin'], variable: '--font-slab', display: 'swap' })
const vazir = Vazirmatn({ subsets: ['arabic', 'latin'], variable: '--font-vazir', display: 'swap' })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const t = getDictionary(locale)
  return {
    metadataBase: new URL(siteUrl),
    title: { default: t.meta.homeTitle, template: `%s · ${t.meta.siteName}` },
    description: t.meta.homeDescription,
    openGraph: { siteName: t.meta.siteName, locale, type: 'website', images: ['/brand/krifi-logo.png'] },
    icons: { icon: '/brand/krifi-logo.png' },
    // Test version: keep it out of search engines until launch.
    robots: { index: false, follow: false },
  }
}

export const viewport: Viewport = { themeColor: '#140c09', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const fonts = [caslon, publicSans, montserrat, slab, vazir].map((f) => f.variable).join(' ')

  return (
    <html lang={locale} dir={localeMeta[locale].dir} className={fonts}>
      <body>
        <a className="skip" href="#main">
          {t.nav.skip}
        </a>
        <CartProvider>
          <Motion />
          <SiteHeader locale={locale} t={t} />
          <main id="main">{children}</main>
          <SiteFooter locale={locale} t={t} />
        </CartProvider>
      </body>
    </html>
  )
}
