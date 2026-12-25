'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { placeOrder } from '@/app/(frontend)/[locale]/actions'
import type { Dictionary } from '@/i18n/dictionaries'
import { formatIQD } from '@/lib/format'
import { useCart } from './CartProvider'

type P = { slug: string; name: string; pack: string; price: number; image: string | null; inStock: boolean }
type Z = { city: 'erbil' | 'sulaymaniyah'; label: string; fee: number; days?: string | null }

export function CartView({ locale, products, zones, t, iqd }: { locale: string; products: P[]; zones: Z[]; t: Dictionary['cart']; iqd: string }) {
  const { items, setQuantity, remove, clear, ready } = useCart()
  const router = useRouter()
  const [city, setCity] = useState<Z['city']>(zones[0]?.city ?? 'sulaymaniyah')
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [bad, setBad] = useState<Set<string>>(new Set())

  const lines = items
    .map((i) => ({ ...i, p: products.find((p) => p.slug === i.slug) }))
    .filter((l): l is typeof l & { p: P } => !!l.p)
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.quantity, 0)
  const zone = zones.find((z) => z.city === city)
  const fee = zone?.fee ?? 0
  const money = (n: number) => `${formatIQD(n, locale)} ${iqd}`

  if (!ready) return <div className="min-h-[40vh]" />
  if (lines.length === 0) {
    return (
      <div className="py-24 grid gap-6 place-items-center text-center">
        <Image src="/brand/krifi-logo.png" alt="" width={110} height={110} className="opacity-30" />
        <p className="display text-[32px]">{t.empty}</p>
        <Link href={`/${locale}/coffee`} className="btn btn-brown">{t.emptyCta} <span className="arrow" aria-hidden>→</span></Link>
      </div>
    )
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setError(null)
    setBad(new Set())
    start(async () => {
      const res = await placeOrder(
        {
          customerName: f.get('customerName'),
          phone: f.get('phone'),
          city,
          area: f.get('area'),
          address: f.get('address'),
          notes: f.get('notes') ?? '',
          items: lines.map((l) => ({ slug: l.slug, quantity: l.quantity })),
        },
        locale,
      )
      if (res.ok) {
        clear()
        router.push(`/${locale}/order/${res.ref}`)
        return
      }
      if (res.error === 'invalid') {
        setBad(new Set(res.fields))
        setError(null)
      } else {
        setError(t.errors[res.error])
      }
    })
  }
  const inv = (n: string) => (bad.has(n) ? { 'aria-invalid': true as const } : {})

  return (
    <div className="grid lg:grid-cols-[1.2fr_1fr] gap-10 lg:gap-16 items-start">
      <section aria-labelledby="cart-h">
        <h2 id="cart-h" className="sr-only">{t.title}</h2>
        <ul className="grid divide-y divide-line border-y border-line">
          {lines.map((l) => (
            <li key={l.slug} className="py-5 grid grid-cols-[84px_1fr_auto] gap-5 items-center">
              <div className="w-[84px] h-[104px] rounded-2xl bg-cream grid place-items-center overflow-hidden">
                {l.p.image ? <Image src={l.p.image} alt="" width={70} height={100} className="h-[88px] w-auto object-contain" /> : <Image src="/brand/krifi-logo.png" alt="" width={48} height={48} />}
              </div>
              <div className="grid gap-1 min-w-0">
                <Link href={`/${locale}/coffee/${l.slug}`} className="display text-[20px] no-underline">{l.p.name}</Link>
                <span className="text-muted text-[14px]">{l.p.pack}</span>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center rounded-full border-2 border-line h-10">
                    <button type="button" className="w-9 h-full" onClick={() => setQuantity(l.slug, l.quantity - 1)} aria-label="−">−</button>
                    <span className="num w-7 text-center font-semibold" aria-live="polite">{l.quantity}</span>
                    <button type="button" className="w-9 h-full" onClick={() => setQuantity(l.slug, l.quantity + 1)} aria-label="+">+</button>
                  </div>
                  <button type="button" className="text-[14px] underline text-muted hover:text-red" onClick={() => remove(l.slug)}>{t.remove}</button>
                </div>
              </div>
              <span className="num font-bold whitespace-nowrap">{money(l.p.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-2 mt-6 num">
          <div className="flex justify-between"><dt>{t.subtotal}</dt><dd>{money(subtotal)}</dd></div>
          <div className="flex justify-between text-muted"><dt>{t.delivery} · {zone?.label}</dt><dd>{money(fee)}</dd></div>
          <div className="flex justify-between display text-[28px] pt-3 border-t border-line mt-2"><dt>{t.total}</dt><dd>{money(subtotal + fee)}</dd></div>
        </dl>
        <p className="mt-3 text-[14px] text-muted">{t.priceNote}</p>
      </section>

      <form onSubmit={submit} className="rounded-[28px] bg-cream p-6 md:p-8 grid gap-5" noValidate>
        <h2 className="display text-[28px]">{t.checkoutTitle}</h2>
        {error && (
          <p role="alert" className="rounded-xl bg-red/10 text-red p-4 font-medium">
            {error}
          </p>
        )}
        <div className="field">
          <label htmlFor="customerName">{t.name}</label>
          <input id="customerName" name="customerName" autoComplete="name" required {...inv('customerName')} />
        </div>
        <div className="field">
          <label htmlFor="phone">{t.phone}</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" dir="ltr" required {...inv('phone')} />
        </div>
        <fieldset className="grid gap-2">
          <legend className="font-semibold text-[15px] mb-2">{t.city}</legend>
          <div className="grid grid-cols-2 gap-3">
            {zones.map((z) => (
              <label key={z.city} className={`rounded-2xl border-2 p-4 cursor-pointer grid gap-1 transition-colors ${city === z.city ? 'border-brown bg-white' : 'border-line'}`}>
                <input type="radio" name="city" value={z.city} checked={city === z.city} onChange={() => setCity(z.city)} className="sr-only" />
                <span className="font-semibold">{z.label}</span>
                <span className="text-[13px] text-muted num">{money(z.fee)}{z.days ? ` · ${z.days}` : ''}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="area">{t.area}</label>
          <input id="area" name="area" required {...inv('area')} />
        </div>
        <div className="field">
          <label htmlFor="address">{t.address}</label>
          <textarea id="address" name="address" rows={3} required autoComplete="street-address" {...inv('address')} />
        </div>
        <div className="field">
          <label htmlFor="notes">{t.notes}</label>
          <input id="notes" name="notes" />
        </div>
        <p className="flex items-center gap-2 font-semibold"><span aria-hidden>💵</span>{t.pay}</p>
        <button type="submit" className="btn btn-brown w-full" disabled={pending}>
          {pending ? t.placing : `${t.place} · ${money(subtotal + fee)}`}
        </button>
      </form>
    </div>
  )
}
