'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import { costPerCup } from '@/lib/costPerCup'
import { formatIQD, formatNumber } from '@/lib/format'

type Props = {
  locale: string
  blends: { slug: string; name: string; pricePerKg: number }[]
  t: {
    blend: string
    grams: string
    cups: string
    price: string
    perCup: string
    share: string
    perMonth: string
    costMonth: string
    segment: string
    segmentNames: { C: string; B: string; A: string }
    ask: string
  }
  iqd: string
}

// 17 g a drink reproduces the 613–747 IQD per cup range in the investor brief.
const DEFAULT_GRAMS = 17

export function CostCalculator({ locale, blends, t, iqd }: Props) {
  const id = useId()
  const [slug, setSlug] = useState(blends[0]?.slug ?? '')
  const [grams, setGrams] = useState(DEFAULT_GRAMS)
  const [cups, setCups] = useState(80)
  const [price, setPrice] = useState(4900)
  const blend = blends.find((b) => b.slug === slug) ?? blends[0]
  if (!blend) return null
  const r = costPerCup({ pricePerKg: blend.pricePerKg, gramsPerCup: grams, cupsPerDay: cups, drinkPrice: price })

  const num = (v: string, min: number, max: number) => Math.max(min, Math.min(max, Number(v) || 0))
  return (
    <div className="grid lg:grid-cols-2 gap-8 lg:gap-14 items-stretch">
      <form className="grid gap-5 content-start" onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor={`${id}b`}>{t.blend}</label>
          <select id={`${id}b`} value={slug} onChange={(e) => setSlug(e.target.value)}>
            {blends.map((b) => (
              <option key={b.slug} value={b.slug}>{b.name} · {formatIQD(b.pricePerKg, locale)} {iqd}/kg</option>
            ))}
          </select>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="field">
            <label htmlFor={`${id}g`}>{t.grams}</label>
            <input id={`${id}g`} type="number" inputMode="decimal" min={6} max={30} step={0.5} value={grams} onChange={(e) => setGrams(num(e.target.value, 6, 30))} />
          </div>
          <div className="field">
            <label htmlFor={`${id}c`}>{t.cups}</label>
            <input id={`${id}c`} type="number" inputMode="numeric" min={1} max={2000} value={cups} onChange={(e) => setCups(num(e.target.value, 1, 2000))} />
          </div>
          <div className="field">
            <label htmlFor={`${id}p`}>{t.price}</label>
            <input id={`${id}p`} type="number" inputMode="numeric" min={0} max={100000} step={250} value={price} onChange={(e) => setPrice(num(e.target.value, 0, 100000))} />
          </div>
        </div>
      </form>
      <div className="rounded-[28px] bg-espresso text-white p-8 md:p-10 grid gap-8 relative overflow-hidden" aria-live="polite">
        <div>
          <p className="eyebrow text-white/50">{t.perCup}</p>
          <p className="display text-yellow text-[clamp(48px,6vw,84px)] num leading-none mt-2">
            {formatIQD(r.costPerCup, locale)} <span className="text-[0.32em] text-white/70 font-sans">{iqd}</span>
          </p>
          <p className="mt-2 text-white/70 num">
            {formatNumber(r.shareOfDrinkPrice * 100, locale, 1)}% {t.share}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-6 border-t border-white/10 pt-6">
          <div>
            <dt className="text-white/50 text-[14px]">{t.perMonth}</dt>
            <dd className="display text-[30px] num">{formatNumber(r.kgPerMonth, locale, 1)} kg</dd>
          </div>
          <div>
            <dt className="text-white/50 text-[14px]">{t.costMonth}</dt>
            <dd className="display text-[30px] num">{formatIQD(r.coffeeCostPerMonth, locale)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <p>
            {t.segment} <strong className="text-yellow">{t.segmentNames[r.segment]}</strong>
          </p>
          <Link href={`/${locale}/business?kg=${Math.round(r.kgPerMonth)}#enquiry`} className="btn btn-yellow">
            {t.ask} <span className="arrow" aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
