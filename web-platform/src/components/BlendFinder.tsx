'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { findBlend, type FinderAnswers } from '@/lib/blendFinder'

type Props = {
  locale: string
  t: {
    machineQ: string
    machine: Record<FinderAnswers['machine'], string>
    drinkQ: string
    drink: Record<FinderAnswers['drink'], string>
    strengthQ: string
    strength: Record<FinderAnswers['strength'], string>
    result: string
    again: string
  }
  products: { slug: string; name: string; tagline?: string | null; image?: string | null }[]
  viewLabel: string
}

export function BlendFinder({ locale, t, products, viewLabel }: Props) {
  const [a, setA] = useState<Partial<FinderAnswers>>({})
  const steps = [
    { key: 'machine' as const, q: t.machineQ, opts: Object.entries(t.machine) as [FinderAnswers['machine'], string][] },
    { key: 'drink' as const, q: t.drinkQ, opts: Object.entries(t.drink) as [FinderAnswers['drink'], string][] },
    { key: 'strength' as const, q: t.strengthQ, opts: Object.entries(t.strength) as [FinderAnswers['strength'], string][] },
  ]
  // Capsule and vending answers skip the drink question.
  const visible = steps.filter((s) => !(s.key === 'drink' && a.machine && a.machine !== 'espresso'))
  const done = visible.every((s) => a[s.key])
  const resultSlug = done ? findBlend({ drink: 'both', ...a } as FinderAnswers) : null
  const result = products.find((p) => p.slug === resultSlug)

  return (
    <div className="grid lg:grid-cols-[1.3fr_1fr] gap-10 items-start">
      <ol className="grid gap-8">
        {visible.map((s, i) => (
          <li key={s.key} className="grid gap-3">
            <p className="font-semibold text-[18px]">
              <span className="num text-khaki me-2">{i + 1}.</span>
              {s.q}
            </p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={s.q}>
              {s.opts.map(([value, label]) => {
                const on = a[s.key] === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setA((prev) => ({ ...prev, [s.key]: value }))}
                    className={`px-5 min-h-[46px] rounded-full border-2 font-medium transition-colors ${on ? 'bg-brown border-brown text-white' : 'border-line hover:border-brown'}`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </li>
        ))}
      </ol>
      <div className="rounded-[28px] bg-cream p-8 min-h-[320px] grid place-items-center text-center relative overflow-hidden" aria-live="polite">
        {result ? (
          <div className="grid gap-4 place-items-center">
            <span className="eyebrow text-muted">{t.result}</span>
            {result.image && <Image src={result.image} alt="" width={160} height={320} className="h-[190px] w-auto bag" />}
            <h3 className="display text-[30px]">{result.name}</h3>
            {result.tagline && <p className="text-muted max-w-[32ch]">{result.tagline}</p>}
            <div className="flex gap-3 flex-wrap justify-center">
              <Link href={`/${locale}/coffee/${result.slug}`} className="btn btn-brown">{viewLabel} <span className="arrow" aria-hidden>→</span></Link>
              <button type="button" className="btn btn-ghost" onClick={() => setA({})}>{t.again}</button>
            </div>
          </div>
        ) : (
          <Image src="/brand/krifi-logo.png" alt="" width={140} height={140} className="opacity-25 animate-[spin_40s_linear_infinite]" />
        )}
      </div>
    </div>
  )
}
