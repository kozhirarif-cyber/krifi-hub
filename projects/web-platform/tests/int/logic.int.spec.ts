// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findBlend } from '@/lib/blendFinder'
import { costPerCup, segmentForKg } from '@/lib/costPerCup'
import { routeLead } from '@/lib/leads'
import { computeOrder, makeOrderRef, PricingError, type PricedProduct } from '@/lib/pricing'

const catalogue: PricedProduct[] = [
  { id: 1, slug: 'super-bar-selected', name: 'Super Bar Selected', pack: '1 kg', retailPrice: 42000, inStock: true },
  { id: 2, slug: 'the-bike', name: 'The Bike', pack: '1 kg', retailPrice: 45000, inStock: true },
  { id: 3, slug: 'ginseng-coffee', name: 'Ginseng', pack: '0.5 kg', retailPrice: 25500, inStock: false },
]

describe('computeOrder', () => {
  it('prices from the catalogue and adds delivery', () => {
    const r = computeOrder([{ slug: 'super-bar-selected', quantity: 2 }, { slug: 'the-bike', quantity: 1 }], catalogue, 5000)
    expect(r.subtotal).toBe(129000)
    expect(r.total).toBe(134000)
    expect(r.lines[0]).toMatchObject({ unitPrice: 42000, lineTotal: 84000 })
  })
  it('merges duplicate lines', () => {
    const r = computeOrder([{ slug: 'the-bike', quantity: 1 }, { slug: 'the-bike', quantity: 2 }], catalogue, 0)
    expect(r.lines).toHaveLength(1)
    expect(r.lines[0].quantity).toBe(3)
  })
  it('rejects unknown, out-of-stock, empty and bad quantities', () => {
    expect(() => computeOrder([{ slug: 'nope', quantity: 1 }], catalogue, 0)).toThrow(PricingError)
    expect(() => computeOrder([{ slug: 'ginseng-coffee', quantity: 1 }], catalogue, 0)).toThrow('out-of-stock')
    expect(() => computeOrder([], catalogue, 0)).toThrow('empty')
    expect(() => computeOrder([{ slug: 'the-bike', quantity: 0 }], catalogue, 0)).toThrow('bad-quantity')
    expect(() => computeOrder([{ slug: 'the-bike', quantity: 1.5 }], catalogue, 0)).toThrow('bad-quantity')
    expect(() => computeOrder([{ slug: 'the-bike', quantity: 51 }], catalogue, 0)).toThrow('bad-quantity')
  })
  it('makes readable order references', () => {
    expect(makeOrderRef()).toMatch(/^KR-[2-9A-HJ-NP-Z]{6}$/)
  })
})

describe('routeLead', () => {
  it('sends each city to its rep and the rest to the owner', () => {
    expect(routeLead('erbil', 'cafe')).toBe('erbil-rep')
    expect(routeLead(' Hawler ', 'hotel')).toBe('erbil-rep')
    expect(routeLead('sulaymaniyah', 'office')).toBe('sulaymaniyah-rep')
    expect(routeLead('Slemani', 'cafe')).toBe('sulaymaniyah-rep')
    expect(routeLead('Duhok', 'cafe')).toBe('owner')
    expect(routeLead('erbil', 'wholesaler')).toBe('owner')
  })
})

describe('costPerCup', () => {
  it('reproduces the investor brief range at 17 g (613–747 IQD at list price)', () => {
    expect(Math.round(costPerCup({ pricePerKg: 36000, gramsPerCup: 17, cupsPerDay: 1, drinkPrice: 4900 }).costPerCup)).toBe(612)
    expect(Math.round(costPerCup({ pricePerKg: 44000, gramsPerCup: 17, cupsPerDay: 1, drinkPrice: 4900 }).costPerCup)).toBe(748)
  })
  it('works out monthly kg and segment', () => {
    const r = costPerCup({ pricePerKg: 42000, gramsPerCup: 17, cupsPerDay: 80, drinkPrice: 4900 })
    expect(r.kgPerMonth).toBeCloseTo(40.8)
    expect(r.segment).toBe('A')
    expect(segmentForKg(14.9)).toBe('C')
    expect(segmentForKg(15)).toBe('B')
    expect(segmentForKg(39.9)).toBe('B')
  })
  it('handles a zero drink price', () => {
    expect(costPerCup({ pricePerKg: 1000, gramsPerCup: 10, cupsPerDay: 1, drinkPrice: 0 }).shareOfDrinkPrice).toBe(0)
  })
})

describe('findBlend', () => {
  it('suggests a real product for each path', () => {
    expect(findBlend({ machine: 'capsule', drink: 'both', strength: 'gentle' })).toBe('capsules-solo-arabica')
    expect(findBlend({ machine: 'vending', drink: 'both', strength: 'strong' })).toBe('da-super-crema')
    expect(findBlend({ machine: 'espresso', drink: 'milk', strength: 'strong' })).toBe('the-bike')
    expect(findBlend({ machine: 'espresso', drink: 'espresso', strength: 'strong' })).toBe('extra-bar')
    expect(findBlend({ machine: 'espresso', drink: 'espresso', strength: 'balanced' })).toBe('super-bar-selected')
  })
})

import { formatIQD, formatNumber } from '@/lib/format'

describe('format', () => {
  it('uses Latin digits in English and Arabic-Indic digits in Kurdish', () => {
    expect(formatIQD(42000, 'en')).toBe('42,000')
    expect(formatIQD(42000, 'ckb')).toBe('٤٢٬٠٠٠')
    expect(formatNumber(40.8, 'ckb', 1)).toBe('٤٠٫٨')
  })
})

import { leadSchema, orderSchema, toLatinDigits } from '@/lib/validation'

describe('phone numbers typed on Kurdish keyboards', () => {
  it('converts Arabic-Indic and Persian digits to Latin digits', () => {
    expect(toLatinDigits('٠٧٥٠ ١٢٣ ٤٥٦٧')).toBe('0750 123 4567')
    expect(toLatinDigits('۰۷۵۰۱۲۳۴۵۶۷')).toBe('07501234567')
  })
  it('accepts them in orders and leads', () => {
    const order = orderSchema.parse({ customerName: 'Test', phone: '٠٧٥٠ ١٢٣ ٤٥٦٧', city: 'erbil', area: 'Ankawa', address: 'Street 1', items: [{ slug: 'the-bike', quantity: 1 }] })
    expect(order.phone).toBe('0750 123 4567')
    const lead = leadSchema.parse({ businessName: 'Café', businessType: 'cafe', city: 'erbil', contactName: 'Test', phone: '۰۷۵۰۱۲۳۴۵۶۷', kgPerMonth: '٢٠', wantsTasting: true })
    expect(lead.phone).toBe('07501234567')
    expect(lead.kgPerMonth).toBe(20)
  })
  it('still rejects letters', () => {
    expect(orderSchema.safeParse({ customerName: 'Test', phone: 'call me', city: 'erbil', area: 'Ankawa', address: 'Street 1', items: [{ slug: 'x', quantity: 1 }] }).success).toBe(false)
  })
})
