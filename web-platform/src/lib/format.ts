/**
 * Number formatting that gives the same result on the server and in every browser.
 * Intl's Kurdish locale data differs between Node and browsers, so Kurdish and Arabic
 * use English grouping, then swap in Arabic-Indic digits like local print.
 */
const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

function localiseDigits(s: string, locale: string): string {
  if (locale !== 'ckb' && locale !== 'ar') return s
  return s.replace(/\d/g, (d) => ARABIC_INDIC[Number(d)]).replace(/,/g, '٬').replace(/\./g, '٫')
}

export function formatNumber(n: number, locale: string, digits = 0): string {
  const s = new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(n)
  return localiseDigits(s, locale)
}

/** Formats IQD amounts (no decimals). */
export function formatIQD(amount: number, locale: string): string {
  return formatNumber(Math.round(amount), locale, 0)
}
