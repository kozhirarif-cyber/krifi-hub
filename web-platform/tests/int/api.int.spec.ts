// @vitest-environment node
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import config from '@/payload.config'

let payload: Payload

describe('access rules (needs seeded local database)', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('public visitors see retail prices but never trade prices', async () => {
    const res = await payload.find({ collection: 'products', overrideAccess: false, limit: 50 })
    expect(res.docs.length).toBeGreaterThan(0)
    for (const p of res.docs) {
      expect(p.retailPrice).toBeGreaterThan(0)
      expect(p.tradePrices).toBeUndefined()
    }
  })

  it('the owner can see trade prices', async () => {
    const owner = await payload.find({ collection: 'users', where: { role: { equals: 'owner' } }, limit: 1 })
    expect(owner.docs[0]).toBeDefined()
    const res = await payload.find({ collection: 'products', overrideAccess: false, user: owner.docs[0], limit: 1 })
    expect(res.docs[0].tradePrices?.horecaC).toBeGreaterThan(0)
  })

  it('anonymous visitors cannot read or create orders and leads through the API', async () => {
    await expect(payload.find({ collection: 'orders', overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'trade-leads', overrideAccess: false })).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'trade-leads',
        overrideAccess: false,
        data: { businessName: 'x', businessType: 'cafe', city: 'erbil', contactName: 'x', phone: '123456789', assignedTo: 'owner', stage: 'new' },
      }),
    ).rejects.toThrow()
  })
})

describe('rep lead visibility', () => {
  it('a rep sees leads routed to them, not wholesale or other-city leads', async () => {
    const p = await getPayload({ config: await config })
    const mk = (businessName: string, city: string, businessType: 'cafe' | 'wholesaler', assignedTo: 'erbil-rep' | 'owner') =>
      p.create({ collection: 'trade-leads', data: { businessName, businessType, city, contactName: 'T', phone: '0750000000', assignedTo, stage: 'new', source: 'test' } })
    const a = await mk('Rep test Hawler cafe', 'hawler', 'cafe', 'erbil-rep')
    const b = await mk('Rep test Erbil wholesaler', 'erbil', 'wholesaler', 'owner')
    try {
      const rep = { id: 9999, role: 'rep', city: 'erbil', collection: 'users' } as never
      const res = await p.find({ collection: 'trade-leads', overrideAccess: false, user: rep, where: { source: { equals: 'test' } }, limit: 50 })
      const names = res.docs.map((d) => d.businessName)
      expect(names).toContain('Rep test Hawler cafe')
      expect(names).not.toContain('Rep test Erbil wholesaler')
    } finally {
      await p.delete({ collection: 'trade-leads', id: a.id })
      await p.delete({ collection: 'trade-leads', id: b.id })
    }
  })
})
