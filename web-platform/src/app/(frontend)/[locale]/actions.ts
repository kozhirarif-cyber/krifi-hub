'use server'

import { headers } from 'next/headers'
import { isLocale } from '@/i18n/config'
import { routeLead } from '@/lib/leads'
import { alertRecipients, sendMail } from '@/lib/notify'
import { payloadClient } from '@/lib/payload'
import { computeOrder, makeOrderRef, PricingError } from '@/lib/pricing'
import { allow } from '@/lib/rateLimit'
import { leadSchema, orderSchema } from '@/lib/validation'

export type LeadState =
  | { status: 'idle' }
  | { status: 'ok' }
  | { status: 'invalid'; fields: string[] }
  | { status: 'limited' }
  | { status: 'error' }

async function clientKey(scope: string) {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'local'
  return `${scope}:${ip}`
}

export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  // Honeypot: real people never fill the hidden "website" field.
  if (String(formData.get('website') ?? '') !== '') return { status: 'ok' }
  if (!allow(await clientKey('lead'), 5)) return { status: 'limited' }

  const cityChoice = String(formData.get('city') ?? '')
  const city = cityChoice === 'other' ? String(formData.get('otherCity') ?? '') : cityChoice
  const kg = String(formData.get('kgPerMonth') ?? '').trim()
  const parsed = leadSchema.safeParse({
    businessName: formData.get('businessName'),
    businessType: formData.get('businessType'),
    city,
    area: formData.get('area') ?? '',
    contactName: formData.get('contactName'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? '',
    currentCoffee: formData.get('currentCoffee') ?? '',
    kgPerMonth: kg === '' ? undefined : kg,
    machine: formData.get('machine') ?? '',
    wantsTasting: formData.get('wantsTasting') === 'on',
    preferredTime: formData.get('preferredTime') ?? '',
    message: formData.get('message') ?? '',
    source: formData.get('source') ?? 'website',
  })
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((i) => String(i.path[0])))]
    return { status: 'invalid', fields: fields.map((f) => (f === 'city' && cityChoice === 'other' ? 'otherCity' : f)) }
  }

  const d = parsed.data
  const locale = String(formData.get('locale') ?? 'en')
  const assignedTo = routeLead(d.city, d.businessType)
  try {
    const payload = await payloadClient()
    const lead = await payload.create({
      collection: 'trade-leads',
      overrideAccess: true,
      data: {
        ...d,
        city: d.city.trim().toLowerCase(),
        kgPerMonth: d.kgPerMonth,
        machine: d.machine || undefined,
        email: d.email || undefined,
        assignedTo,
        stage: 'new',
        locale: isLocale(locale) ? locale : 'en',
      },
    })
    await sendMail({
      to: alertRecipients.lead(assignedTo),
      subject: `New ${d.wantsTasting ? 'tasting request' : 'trade enquiry'}: ${d.businessName} (${d.city})`,
      text: [
        `Business: ${d.businessName} (${d.businessType})`,
        `City / area: ${d.city} / ${d.area}`,
        `Contact: ${d.contactName}, ${d.phone}${d.email ? `, ${d.email}` : ''}`,
        `Current coffee: ${d.currentCoffee || '-'}`,
        `kg a month: ${d.kgPerMonth ?? '-'}   Machine: ${d.machine || '-'}`,
        `Tasting: ${d.wantsTasting ? 'yes' : 'no'}   Preferred time: ${d.preferredTime || '-'}`,
        `Message: ${d.message || '-'}`,
        `Assigned to: ${assignedTo}   Lead id: ${lead.id}`,
      ].join('\n'),
    })
    return { status: 'ok' }
  } catch (err) {
    console.error('[lead] save failed', err)
    return { status: 'error' }
  }
}

export type OrderResult =
  | { ok: true; ref: string }
  | { ok: false; error: 'invalid'; fields: string[] }
  | { ok: false; error: 'limited' | 'failed' | 'zone' | PricingError['code']; slug?: string }

export async function placeOrder(input: unknown, locale: string): Promise<OrderResult> {
  if (!allow(await clientKey('order'), 5)) return { ok: false, error: 'limited' }
  const parsed = orderSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'invalid', fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] }
  }
  const d = parsed.data
  const loc = isLocale(locale) ? locale : 'en'
  try {
    const payload = await payloadClient()
    const zones = await payload.find({ collection: 'delivery-zones', where: { city: { equals: d.city }, active: { equals: true } }, limit: 1 })
    const zone = zones.docs[0]
    if (!zone) return { ok: false, error: 'zone' }

    const found = await payload.find({
      collection: 'products',
      where: { slug: { in: d.items.map((i) => i.slug) } },
      locale: loc,
      limit: 50,
    })
    const totals = computeOrder(
      d.items,
      found.docs.map((p) => ({ id: p.id, slug: p.slug, name: p.name, pack: p.pack, retailPrice: p.retailPrice, inStock: !!p.inStock })),
      zone.fee,
    )

    let ref = makeOrderRef()
    for (let i = 0; i < 3; i++) {
      const clash = await payload.find({ collection: 'orders', where: { ref: { equals: ref } }, limit: 1, overrideAccess: true })
      if (!clash.docs[0]) break
      ref = makeOrderRef()
    }
    await payload.create({
      collection: 'orders',
      overrideAccess: true,
      data: {
        ref,
        status: 'new',
        customerName: d.customerName,
        phone: d.phone,
        city: d.city,
        area: d.area,
        address: d.address,
        notes: d.notes,
        items: totals.lines.map((l) => ({
          product: l.productId as number,
          name: l.name,
          pack: l.pack,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        total: totals.total,
        paymentMethod: 'cash-on-delivery',
        locale: loc,
      },
    })
    await sendMail({
      to: alertRecipients.orders(),
      subject: `New website order ${ref}: ${totals.total.toLocaleString('en-US')} IQD (${d.city})`,
      text: [
        `Order ${ref} · cash on delivery`,
        `${d.customerName}, ${d.phone}`,
        `${d.city} / ${d.area}`,
        d.address,
        d.notes ? `Notes: ${d.notes}` : '',
        '',
        ...totals.lines.map((l) => `${l.quantity} × ${l.name} (${l.pack}) = ${l.lineTotal.toLocaleString('en-US')} IQD`),
        `Delivery: ${totals.deliveryFee.toLocaleString('en-US')} IQD`,
        `TOTAL: ${totals.total.toLocaleString('en-US')} IQD`,
      ].join('\n'),
    })
    return { ok: true, ref }
  } catch (err) {
    if (err instanceof PricingError) return { ok: false, error: err.code, slug: err.slug }
    console.error('[order] failed', err)
    return { ok: false, error: 'failed' }
  }
}
