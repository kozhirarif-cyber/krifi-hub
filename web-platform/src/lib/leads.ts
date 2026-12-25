export type LeadOwner = 'erbil-rep' | 'sulaymaniyah-rep' | 'owner'

/**
 * Routing from the go-to-market plan (doc04): each rep owns their city,
 * wholesalers and every other city go to the owner.
 */
export function routeLead(city: string, businessType: string): LeadOwner {
  if (businessType === 'wholesaler') return 'owner'
  const c = city.trim().toLowerCase()
  if (c === 'erbil' || c === 'hewler' || c === 'hawler') return 'erbil-rep'
  if (c === 'sulaymaniyah' || c === 'sulaimani' || c === 'slemani' || c === 'sulaimaniyah') return 'sulaymaniyah-rep'
  return 'owner'
}
