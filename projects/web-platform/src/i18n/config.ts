/** Arabic ('ar') is defined in the CMS and switches on in January (decision 2A). */
export const locales = ['en', 'ckb'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const localeMeta: Record<Locale, { label: string; dir: 'ltr' | 'rtl'; hreflang: string }> = {
  en: { label: 'English', dir: 'ltr', hreflang: 'en' },
  ckb: { label: 'کوردی', dir: 'rtl', hreflang: 'ckb' },
}

export const isLocale = (v: string): v is Locale => (locales as readonly string[]).includes(v)
