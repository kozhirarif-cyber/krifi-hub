'use client'

import { startTransition, useActionState, useState } from 'react'
import { submitLead, type LeadState } from '@/app/(frontend)/[locale]/actions'
import type { Dictionary } from '@/i18n/dictionaries'

export function LeadForm({ locale, t, defaultKg, defaultType }: { locale: string; t: Dictionary['form']; defaultKg?: string; defaultType?: string }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, { status: 'idle' })
  const [city, setCity] = useState('erbil')
  const bad = state.status === 'invalid' ? new Set(state.fields) : new Set<string>()
  const inv = (name: string) => (bad.has(name) ? { 'aria-invalid': true as const, 'aria-describedby': `${name}-err` } : {})
  const err = (name: string, msg = t.invalid) =>
    bad.has(name) ? (
      <span id={`${name}-err`} className="err">
        {msg}
      </span>
    ) : null

  if (state.status === 'ok') {
    return (
      <div className="rounded-[28px] bg-cream p-10 grid gap-3 text-center place-items-center" role="status">
        <span className="text-[44px]" aria-hidden>☕</span>
        <p className="display text-[30px]">{t.sent}</p>
        <p className="text-muted">{t.sentDetail}</p>
      </div>
    )
  }

  return (
    <form
      className="grid gap-5"
      noValidate
      // Submitting through a transition (not form action) keeps what the visitor typed if a field needs fixing.
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="source" value="website-business" />
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.status === 'invalid' && <p role="alert" className="rounded-xl bg-red/10 text-red p-4 font-medium">{t.error}</p>}
      {state.status === 'limited' && <p role="alert" className="rounded-xl bg-red/10 text-red p-4 font-medium">{t.tooMany}</p>}
      {state.status === 'error' && <p role="alert" className="rounded-xl bg-red/10 text-red p-4 font-medium">{t.failed}</p>}

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="field">
          <label htmlFor="businessName">{t.businessName}</label>
          <input id="businessName" name="businessName" required autoComplete="organization" {...inv('businessName')} />
          {err('businessName')}
        </div>
        <div className="field">
          <label htmlFor="businessType">{t.businessType}</label>
          <select id="businessType" name="businessType" defaultValue={defaultType ?? 'cafe'} {...inv('businessType')}>
            {Object.entries(t.types).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="field">
          <label htmlFor="city">{t.city}</label>
          <select id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)}>
            {Object.entries(t.cities).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
        {city === 'other' ? (
          <div className="field">
            <label htmlFor="otherCity">{t.otherCity}</label>
            <input id="otherCity" name="otherCity" required {...inv('otherCity')} />
            {err('otherCity')}
          </div>
        ) : (
          <div className="field">
            <label htmlFor="area">{t.area}</label>
            <input id="area" name="area" {...inv('area')} />
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="field">
          <label htmlFor="contactName">{t.contactName}</label>
          <input id="contactName" name="contactName" required autoComplete="name" {...inv('contactName')} />
          {err('contactName')}
        </div>
        <div className="field">
          <label htmlFor="phone">{t.phone}</label>
          <input id="phone" name="phone" type="tel" required autoComplete="tel" dir="ltr" inputMode="tel" {...inv('phone')} />
          {err('phone', t.invalidPhone)}
        </div>
        <div className="field">
          <label htmlFor="email">{t.email}</label>
          <input id="email" name="email" type="email" autoComplete="email" dir="ltr" {...inv('email')} />
          {err('email')}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        <div className="field">
          <label htmlFor="currentCoffee">{t.currentCoffee}</label>
          <input id="currentCoffee" name="currentCoffee" />
        </div>
        <div className="field">
          <label htmlFor="kgPerMonth">{t.kgPerMonth}</label>
          <input id="kgPerMonth" name="kgPerMonth" type="number" min={0} max={5000} inputMode="numeric" defaultValue={defaultKg} {...inv('kgPerMonth')} />
          {err('kgPerMonth')}
        </div>
        <div className="field">
          <label htmlFor="machine">{t.machine}</label>
          <select id="machine" name="machine" defaultValue="">
            <option value="">—</option>
            {Object.entries(t.machines).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-3 font-semibold cursor-pointer">
        <input type="checkbox" name="wantsTasting" defaultChecked className="w-5 h-5 accent-[var(--color-brown)]" />
        {t.wantsTasting}
      </label>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="field">
          <label htmlFor="preferredTime">{t.preferredTime}</label>
          <input id="preferredTime" name="preferredTime" />
        </div>
        <div className="field">
          <label htmlFor="message">{t.message}</label>
          <textarea id="message" name="message" rows={3} />
        </div>
      </div>

      <div>
        <button type="submit" className="btn btn-brown" disabled={pending}>
          {pending ? t.sending : t.send} {!pending && <span className="arrow" aria-hidden>→</span>}
        </button>
      </div>
    </form>
  )
}
