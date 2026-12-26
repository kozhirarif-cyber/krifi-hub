import { createRequest } from '../../core/actions';
import type { Session } from '../../core/session';
import type { CollectionDef, RecordData, StoredRecord } from '../../core/types';
import { SETTINGS_DEF, SETTINGS_ID } from '../admin/defs';
import { CLIENTS_DEF, PRICE_LISTS_DEF, PRICES_DEF } from '../clients/defs';
import { MOVEMENTS_DEF, PRODUCTS_DEF, SUPPLIERS_DEF } from '../inventory/defs';
import { PAYMENTS_DEF } from '../sales/defs';
import type { SaleDraft, SaleLine } from '../sales/lines';
import { completeSale, NO_PARTY, saleRequest } from '../sales/posting';

/**
 * Practice data for the demo. Every name is a sample. Nothing here is real,
 * and nothing leaves the browser tab.
 */

const DAY = 86_400_000;

const COMPANY = {
  companyName: 'Sample Beverage Company',
  address: 'Sample Street 1\nSample City',
  phone: '000 000 0000',
  currency: 'USD',
  taxRate: 5,
  invoicePrefix: 'INV',
};

const product = (productId: string, name: string, type: string, pack: string, unit: string) => ({
  productId,
  name,
  brand: 'Sample',
  type,
  pack,
  unit,
});

const PRODUCTS: RecordData[] = [
  {
    ...product('S01', 'Sample Cola 330 ml', 'Soft drink', '24 cans', 'Case'),
    costPrice: 6,
    sellPrice: 9,
    reorderLevel: 10,
  },
  {
    ...product('S02', 'Sample Orange Juice 1 L', 'Juice', '12 cartons', 'Case'),
    costPrice: 11,
    sellPrice: 16,
    reorderLevel: 8,
  },
  {
    ...product('S03', 'Sample Coffee Beans 1 kg', 'Coffee', '1 kg bag', 'Bag'),
    costPrice: 14,
    sellPrice: 22,
    reorderLevel: 5,
  },
  {
    ...product('S04', 'Sample Still Water 500 ml', 'Water', '12 bottles', 'Case'),
    costPrice: 2,
    sellPrice: 3.5,
    reorderLevel: 20,
  },
];

/** Product ID, quantity, batch, and days until the batch expires. */
const STOCK_IN: [string, number, string, number][] = [
  ['s01', 60, 'B-101', 240],
  ['s02', 14, 'B-102', 25],
  ['s03', 6, 'B-103', 300],
  ['s04', 40, 'B-104', 400],
];

/** Saves records one after another, each a moment later so they keep their order. */
function seeder(session: Session, today: Date) {
  let tick = 0;
  const moment = (offset: number) => {
    tick += 1;
    return new Date(today.getTime() + offset + tick);
  };
  return {
    session,
    moment,
    day: (days: number) => new Date(today.getTime() + days * DAY).toISOString().slice(0, 10),
    add: (moduleId: string, def: CollectionDef, data: RecordData, id?: string) =>
      session.storeFor(moduleId).save(createRequest(def, data, session.actor, moment(-DAY), id)),
  };
}

type Seeder = ReturnType<typeof seeder>;

async function seedInventory(seed: Seeder): Promise<void> {
  const supplier = await seed.add('inventory', SUPPLIERS_DEF, {
    name: 'Sample Drinks Import',
    country: 'Sample Country',
  });
  for (const item of PRODUCTS) {
    await seed.add('inventory', PRODUCTS_DEF, { ...item, supplier: supplier.record.id });
  }
  for (const [productId, quantity, batch, days] of STOCK_IN) {
    await seed.add('inventory', MOVEMENTS_DEF, {
      date: seed.day(-10),
      product: productId,
      type: 'in',
      quantity,
      batch,
      expiry: seed.day(days),
    });
  }
}

async function seedClients(seed: Seeder) {
  const hotels = await seed.add('clients', PRICE_LISTS_DEF, { name: 'Hotels', currency: 'USD' });
  const priceList = hotels.record.id;
  await seed.add('clients', PRICES_DEF, { priceList, product: 's01', price: 8 });
  const hotel = await seed.add('clients', CLIENTS_DEF, {
    name: 'Sample Grand Hotel',
    type: 'Hotel',
    status: 'active',
    city: 'Sample City',
    address: 'Sample Avenue 5',
    priceList,
  });
  const cafe = await seed.add('clients', CLIENTS_DEF, {
    name: 'Sample Corner Café',
    type: 'Café',
    status: 'active',
    city: 'Sample City',
  });
  return { hotel, cafe };
}

function line(index: number, quantity: number, unitPrice: number): SaleLine {
  const item = PRODUCTS[index];
  return {
    product: String(item.productId).toLowerCase(),
    name: String(item.name),
    unit: String(item.unit),
    quantity,
    unitPrice,
  };
}

/** Enters a sale the same way the Sales screen does, so stock and invoices follow. */
async function sell(seed: Seeder, client: StoredRecord, days: number, lines: SaleLine[]) {
  const { session } = seed;
  const name = String(client.record.data.name);
  const draft: SaleDraft = {
    date: seed.day(days),
    client: client.record.id,
    lines,
    discount: 0,
    taxRate: COMPANY.taxRate,
    currency: COMPANY.currency,
    note: '',
  };
  const context = {
    stores: {
      sales: session.storeFor('sales'),
      inventory: session.storeFor('inventory'),
      invoices: session.storeFor('invoices'),
    },
    actor: session.actor,
    seller: {
      ...NO_PARTY,
      name: COMPANY.companyName,
      address: COMPANY.address,
      phone: COMPANY.phone,
    },
    client: {
      ...NO_PARTY,
      id: client.record.id,
      name,
      address: String(client.record.data.address ?? ''),
    },
    invoicePrefix: COMPANY.invoicePrefix,
  };
  const at = seed.moment(-3_600_000);
  const stored = await context.stores.sales.save(saleRequest(draft, name, session.actor, at));
  await completeSale(context, stored, at);
}

/** Fills a demo session with a small, believable company. */
export async function seedDemo(session: Session, today: Date = new Date()): Promise<void> {
  const seed = seeder(session, today);
  await seed.add('admin', SETTINGS_DEF, COMPANY, SETTINGS_ID);
  await seedInventory(seed);
  const { hotel, cafe } = await seedClients(seed);
  await sell(seed, hotel, -3, [line(0, 52, 8), line(2, 2, 22)]);
  await sell(seed, cafe, -1, [line(1, 8, 16), line(3, 10, 3.5)]);
  await seed.add('sales', PAYMENTS_DEF, {
    date: seed.day(-2),
    invoice: 'inv-0001',
    amount: 300,
    method: 'Bank transfer',
  });
}
