import type { Session } from '../../core/session';
import { DepartmentPage } from '../../ui/DepartmentPage';
import type { Section } from '../../ui/DepartmentPage';
import {
  CLIENT_LINKS,
  CLIENT_TABS,
  CLIENTS_DEF,
  CONTACT_LINKS,
  CONTACTS_DEF,
  PRICE_LINKS,
  PRICE_LISTS_DEF,
  PRICES_DEF,
} from './defs';
import { priceProblem } from './pricing';

const SECTIONS: Record<string, Section> = {
  '': {
    def: CLIENTS_DEF,
    links: CLIENT_LINKS,
    hint: 'Every business you sell to. Choose a price list to give a client its own prices; without one the client pays each product’s normal selling price.',
  },
  contacts: {
    def: CONTACTS_DEF,
    links: CONTACT_LINKS,
    hint: 'Additional people at a client, beside the main contact.',
  },
  'price-lists': {
    def: PRICE_LISTS_DEF,
    hint: 'A named set of prices, such as “Hotels” or “Wholesale”. Create the list here, then fill it on the Prices tab.',
  },
  prices: {
    def: PRICES_DEF,
    links: PRICE_LINKS,
    check: priceProblem,
    hint: 'One line per product on a price list. A product can appear once on each list.',
  },
};

/** The Client data department: clients, their contacts, and price lists. */
export function ClientsPage({ session, tab }: { session: Session; tab: string }) {
  return (
    <DepartmentPage
      session={session}
      tab={tab}
      moduleId="clients"
      title="Client data"
      tabs={CLIENT_TABS}
      sections={SECTIONS}
    />
  );
}
