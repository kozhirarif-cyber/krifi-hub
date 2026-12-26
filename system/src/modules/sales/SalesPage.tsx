import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import type { RecordEnvelope } from '../../core/types';
import { DepartmentPage } from '../../ui/DepartmentPage';
import type { PageProps, Section } from '../../ui/DepartmentPage';
import { PAYMENT_LINKS, PAYMENTS_DEF, RETURN_LINKS, RETURNS_DEF, SALES_TABS } from './defs';
import { restockReturn } from './restock';
import { SalesTab } from './SalesTab';

function restock(session: Session, record: RecordEnvelope) {
  const allowed = canEdit(session.access.inventory ?? 'none');
  const inventory = allowed ? session.storeFor('inventory') : null;
  return restockReturn(inventory, record, session.actor, new Date());
}

const SECTIONS: Record<string, Section> = {
  payments: {
    def: PAYMENTS_DEF,
    links: PAYMENT_LINKS,
    hint: 'Money received against an invoice. The Invoices department shows what is still owed.',
  },
  returns: {
    def: RETURNS_DEF,
    links: RETURN_LINKS,
    afterCreate: restock,
    hint: 'Goods a client sent back. The credited amount lowers what the client owes. Goods that can be sold again go back into stock when the return is added; changing or deleting a return later does not change stock.',
  },
};

/** The Sales department: sales entry, payments and returns. */
export function SalesPage({ session, tab }: PageProps) {
  return (
    <DepartmentPage
      session={session}
      tab={tab}
      moduleId="sales"
      title="Sales"
      tabs={SALES_TABS}
      sections={SECTIONS}
      renderTab={(current) => (current === '' ? <SalesTab session={session} /> : undefined)}
    />
  );
}
