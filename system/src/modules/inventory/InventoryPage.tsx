import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import type { CollectionDef } from '../../core/types';
import { CollectionManager } from '../../ui/CollectionManager';
import { LinkedCollection } from '../../ui/LinkedCollection';
import type { Link } from '../../ui/LinkedCollection';
import { AccessBadge, Empty } from '../../ui/States';
import { currentTab, Tabs } from '../../ui/Tabs';
import type { SaveCheck } from '../../ui/useCollection';
import {
  INVENTORY_TABS,
  MOVEMENT_LINKS,
  MOVEMENTS_DEF,
  PRODUCT_LINKS,
  PRODUCTS_DEF,
  SHIPMENT_LINKS,
  SHIPMENTS_DEF,
  SUPPLIERS_DEF,
} from './defs';
import { movementProblem } from './stock';
import { StockTab } from './StockTab';

const MODULE_ID = 'inventory';

interface Section {
  def: CollectionDef;
  hint: string;
  links?: Record<string, Link>;
  check?: SaveCheck;
}

const SECTIONS: Record<string, Section> = {
  movements: {
    def: MOVEMENTS_DEF,
    links: MOVEMENT_LINKS,
    check: movementProblem,
    hint: 'Every delivery received, every sale sent out, and every correction after a stock count. Stock is the sum of these lines, so record each one.',
  },
  products: {
    def: PRODUCTS_DEF,
    links: PRODUCT_LINKS,
    hint: 'Everything you buy and sell. The product ID is your own short code and cannot change later. Prices are in the company currency.',
  },
  suppliers: {
    def: SUPPLIERS_DEF,
    hint: 'The companies you import or buy from.',
  },
  shipments: {
    def: SHIPMENTS_DEF,
    links: SHIPMENT_LINKS,
    hint: 'Orders on their way from a supplier. When goods arrive, set the status to Received and record the stock in, choosing this shipment.',
  },
};

function SectionTab({ tab, session }: { tab: string; session: Session }) {
  const section = SECTIONS[tab];
  const shared = {
    moduleId: MODULE_ID,
    def: section.def,
    store: session.storeFor(MODULE_ID),
    actor: session.actor,
    canEdit: canEdit(session.access[MODULE_ID] ?? 'none'),
    check: section.check,
  };
  return (
    <section aria-labelledby="section-title">
      <h2 id="section-title">{INVENTORY_TABS.find((item) => item.id === tab)?.label}</h2>
      <p className="hint">{section.hint}</p>
      {section.links ? (
        <LinkedCollection key={tab} links={section.links} {...shared} />
      ) : (
        <CollectionManager key={tab} {...shared} />
      )}
    </section>
  );
}

/** The Inventory department: stock, stock movements, products, suppliers and shipments. */
export function InventoryPage({ session, tab }: { session: Session; tab: string }) {
  const level = session.access[MODULE_ID] ?? 'none';
  const current = currentTab(INVENTORY_TABS, tab);
  return (
    <main>
      <p className="eyebrow">Department</p>
      <h1>Inventory</h1>
      <p>
        Your access: <AccessBadge level={level} />
      </p>
      {level === 'none' ? (
        <Empty>You do not have access to this department. Ask the admin to invite you.</Empty>
      ) : (
        <>
          <Tabs
            base={MODULE_ID}
            label="Inventory sections"
            tabs={INVENTORY_TABS}
            current={current}
          />
          {current ? (
            <SectionTab tab={current} session={session} />
          ) : (
            <StockTab session={session} />
          )}
        </>
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
