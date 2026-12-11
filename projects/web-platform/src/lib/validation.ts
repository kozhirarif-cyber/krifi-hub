import { z } from 'zod'

/** Kurdish and Arabic keyboards type ٠-٩ or ۰-۹; store phone numbers with Latin digits. */
export function toLatinDigits(v: string): string {
  return v.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
}

const phone = z
  .string()
  .transform(toLatinDigits)
  .pipe(z.string()
  .trim()
  .min(7, 'phone')
  .max(20, 'phone')
  .regex(/^[+0-9\s()-]+$/, 'phone'))

export const leadSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  businessType: z.enum(['cafe', 'restaurant', 'hotel', 'office', 'wholesaler', 'other']),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().max(80).optional().default(''),
  contactName: z.string().trim().min(2).max(80),
  phone,
  email: z.union([z.literal(''), z.email().max(120)]).optional().default(''),
  currentCoffee: z.string().trim().max(120).optional().default(''),
  kgPerMonth: z.preprocess((v) => (typeof v === 'string' ? toLatinDigits(v) : v), z.coerce.number().min(0).max(5000).optional()),
  machine: z.enum(['own', 'supplier', 'none', '']).optional().default(''),
  wantsTasting: z.boolean().default(true),
  preferredTime: z.string().trim().max(80).optional().default(''),
  message: z.string().trim().max(2000).optional().default(''),
  source: z.string().trim().max(60).optional().default('website'),
})
export type LeadInput = z.infer<typeof leadSchema>

export const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  phone,
  city: z.enum(['erbil', 'sulaymaniyah']),
  area: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(400),
  notes: z.string().trim().max(500).optional().default(''),
  items: z
    .array(z.object({ slug: z.string().min(1).max(80), quantity: z.number().int().min(1).max(50) }))
    .min(1)
    .max(20),
})
export type OrderInput = z.infer<typeof orderSchema>
