/**
 * Seeds products, delivery zones, site settings and the first owner account.
 * Safe to run more than once: existing records are updated, not duplicated.
 * Run with: npm run seed
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import { products, zones } from './data'

const payload = await getPayload({ config })

for (const p of products) {
  const base = {
    slug: p.slug,
    brand: p.brand,
    category: p.category,
    uses: p.uses,
    code: p.code,
    netWeightGrams: p.netWeightGrams,
    retailPrice: p.retailPrice,
    tradePrices: p.trade,
    imagePath: p.imagePath,
    accent: p.accent,
    featured: p.featured ?? false,
    sortOrder: p.sortOrder,
    sensory: p.sensory,
    inStock: true,
    ...p.en,
  }
  const existing = await payload.find({ collection: 'products', where: { slug: { equals: p.slug } }, limit: 1 })
  const doc = existing.docs[0]
    ? await payload.update({ collection: 'products', id: existing.docs[0].id, data: base, locale: 'en' })
    : await payload.create({ collection: 'products', data: base, locale: 'en' })
  await payload.update({ collection: 'products', id: doc.id, data: p.ckb, locale: 'ckb' })
  console.log(`product  ${p.slug}`)
}

for (const z of zones) {
  const existing = await payload.find({ collection: 'delivery-zones', where: { city: { equals: z.city } }, limit: 1 })
  const data = { city: z.city, fee: z.fee, active: true, ...z.en }
  const doc = existing.docs[0]
    ? await payload.update({ collection: 'delivery-zones', id: existing.docs[0].id, data, locale: 'en' })
    : await payload.create({ collection: 'delivery-zones', data, locale: 'en' })
  await payload.update({ collection: 'delivery-zones', id: doc.id, data: z.ckb, locale: 'ckb' })
  console.log(`zone     ${z.city}`)
}

// Contacts from the sales brochure. Marked unconfirmed until the owner ticks the box.
await payload.updateGlobal({
  slug: 'site-settings',
  locale: 'en',
  data: {
    sulaymaniyah: {
      phone: '+964 770 123 9696',
      whatsapp: '9647701239696',
      address: 'Ashti Street, Nazgull Complex, Sulaymaniyah',
      hours: 'Sunday to Thursday',
    },
    erbil: { phone: '', whatsapp: '', address: 'Erbil', hours: 'Sunday to Thursday' },
    contactsConfirmed: false,
  },
})
await payload.updateGlobal({
  slug: 'site-settings',
  locale: 'ckb',
  data: {
    sulaymaniyah: { address: 'شەقامی ئاشتی، کۆمەڵگای نازگوڵ، سلێمانی', hours: 'یەکشەممە تا پێنجشەممە' },
    erbil: { address: 'هەولێر', hours: 'یەکشەممە تا پێنجشەممە' },
  },
})
console.log('settings site-settings')

const email = process.env.SEED_ADMIN_EMAIL
const password = process.env.SEED_ADMIN_PASSWORD
if (email && password) {
  const existing = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
  if (!existing.docs[0]) {
    await payload.create({ collection: 'users', data: { email, password, name: 'Owner', role: 'owner' } })
    console.log(`user     ${email} (owner)`)
  }
} else {
  console.log('user     skipped: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env')
}

process.exit(0)
