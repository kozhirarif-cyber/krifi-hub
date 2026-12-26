import type { Session } from '../../core/session';
import { DepartmentPage } from '../../ui/DepartmentPage';
import type { Section } from '../../ui/DepartmentPage';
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

/** The Inventory department: stock, stock movements, products, suppliers and shipments. */
export function InventoryPage({ session, tab }: { session: Session; tab: string }) {
  return (
    <DepartmentPage
      session={session}
      tab={tab}
      moduleId="inventory"
      title="Inventory"
      tabs={INVENTORY_TABS}
      sections={SECTIONS}
      renderTab={(current) => (current === '' ? <StockTab session={session} /> : undefined)}
    />
  );
}
