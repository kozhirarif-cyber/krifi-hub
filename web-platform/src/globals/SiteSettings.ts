import { revalidateGlobal } from '../hooks/revalidateSite'
import type { GlobalConfig } from 'payload'
import { anyone, isOwner } from '../access/roles'

const cityContact = (name: string, label: string) => ({
  name,
  label,
  type: 'group' as const,
  fields: [
    {
      type: 'row' as const,
      fields: [
        { name: 'phone', type: 'text' as const },
        { name: 'whatsapp', type: 'text' as const, admin: { description: 'International format, digits only, e.g. 9647701234567' } },
      ],
    },
    { name: 'address', type: 'textarea' as const, localized: true },
    { name: 'hours', type: 'text' as const, localized: true },
    { name: 'mapUrl', type: 'text' as const },
  ],
})

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  access: { read: anyone, update: isOwner },
  hooks: { afterChange: [revalidateGlobal] },
  admin: { description: 'Contacts shown across the website. The seeded values come from the brochure and must be confirmed.' },
  fields: [
    cityContact('erbil', 'Erbil'),
    cityContact('sulaymaniyah', 'Sulaymaniyah'),
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email' },
        { name: 'instagram', type: 'text', admin: { description: 'Handle without @' } },
      ],
    },
    {
      name: 'contactsConfirmed',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tick once the phone numbers and addresses are real. Until then the site shows a "test data" note.' },
    },
  ],
}
