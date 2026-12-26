import { useCallback, useEffect, useState } from 'react';
import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import type { RecordData, RecordEnvelope } from '../../core/types';
import { SETTINGS_DEF, SETTINGS_ID } from '../admin/defs';
import { NO_PARTY, partyFrom } from './posting';
import type { Party, SaleContext } from './posting';

/** Everything a sale needs from the other departments. */
export interface SaleData {
  status: 'loading' | 'ready' | 'blocked' | 'error';
  error: string | null;
  clients: RecordEnvelope[];
  prices: RecordEnvelope[];
  products: RecordEnvelope[];
  movements: RecordEnvelope[];
  /** Company settings from Admin, or null when they cannot be read. */
  company: RecordData | null;
}

const EMPTY: SaleData = {
  status: 'loading',
  error: null,
  clients: [],
  prices: [],
  products: [],
  movements: [],
  company: null,
};

async function load(session: Session): Promise<SaleData> {
  const records = async (moduleId: string, collection: string) =>
    (await session.storeFor(moduleId).list(collection)).map((stored) => stored.record);
  const readable = (moduleId: string) => (session.access[moduleId] ?? 'none') !== 'none';
  const [clients, prices, products, movements, settings] = await Promise.all([
    records('clients', 'clients'),
    records('clients', 'prices'),
    records('inventory', 'products'),
    records('inventory', 'movements'),
    readable('admin') ? records('admin', SETTINGS_DEF.name) : Promise.resolve([]),
  ]);
  const company = settings.find((record) => record.id === SETTINGS_ID && !record.deletedAt);
  return {
    ...EMPTY,
    status: 'ready',
    clients,
    prices,
    products,
    movements,
    company: company?.data ?? null,
  };
}

/** Loads clients, prices, products, stock and company settings for the sale screen. */
export function useSaleData(session: Session) {
  const [data, setData] = useState<SaleData>(EMPTY);

  const reload = useCallback(async () => {
    const open = (moduleId: string) => (session.access[moduleId] ?? 'none') !== 'none';
    if (!open('clients') || !open('inventory')) return setData({ ...EMPTY, status: 'blocked' });
    try {
      setData(await load(session));
    } catch (caught) {
      const error = caught instanceof Error ? caught.message : 'Could not load.';
      setData({ ...EMPTY, status: 'error', error });
    }
  }, [session]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...data, reload };
}

function sellerFrom(company: RecordData | null): Party {
  if (!company) return NO_PARTY;
  const text = (key: string) => String(company[key] ?? '');
  return {
    ...NO_PARTY,
    name: text('companyName'),
    address: text('address'),
    phone: text('phone'),
    email: text('email'),
  };
}

/** Who and where a sale writes to, given what this person may edit. */
export function saleContext(
  session: Session,
  company: RecordData | null,
  client: RecordEnvelope | null,
): SaleContext {
  const editable = (moduleId: string) =>
    canEdit(session.access[moduleId] ?? 'none') ? session.storeFor(moduleId) : null;
  return {
    stores: {
      sales: session.storeFor('sales'),
      inventory: editable('inventory'),
      invoices: editable('invoices'),
    },
    actor: session.actor,
    seller: sellerFrom(company),
    client: partyFrom(client, 'name'),
    invoicePrefix: String(company?.invoicePrefix ?? '') || 'INV',
  };
}
