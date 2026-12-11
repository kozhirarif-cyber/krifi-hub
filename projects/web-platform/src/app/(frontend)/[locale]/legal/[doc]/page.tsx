import { notFound } from 'next/navigation'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

const DOCS = ['terms', 'privacy', 'delivery'] as const
type Doc = (typeof DOCS)[number]

export function generateStaticParams() {
  return DOCS.map((doc) => ({ doc }))
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string; doc: string }> }) {
  const { locale, doc } = await params
  if (!isLocale(locale) || !(DOCS as readonly string[]).includes(doc)) notFound()
  const t = getDictionary(locale)
  const d = t.legal[doc as Doc]
  return (
    <article className="wrap py-20 grid gap-6 max-w-[820px]">
      <h1 className="display h-lg text-brown">{d.title}</h1>
      <p role="note" className="rounded-xl bg-yellow/60 p-4 font-medium">{t.legal.draft}</p>
      <p className="lede text-muted">{d.body}</p>
    </article>
  )
}
