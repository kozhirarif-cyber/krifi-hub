import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import { DepartmentPage } from '../../ui/DepartmentPage';
import type { PageProps } from '../../ui/DepartmentPage';
import { SettingsForm } from '../../ui/SettingsForm';
import { INVOICE_TABS, LAYOUT_DEF, LAYOUT_ID } from './defs';
import { InvoicesTab } from './InvoicesTab';
import { InvoiceView } from './InvoiceView';

const MODULE_ID = 'invoices';
const NO_SECTIONS = {};

function LayoutTab({ session }: { session: Session }) {
  return (
    <section aria-labelledby="layout-title">
      <h2 id="layout-title">Layout</h2>
      <p className="hint">
        How every invoice looks when printed. Save, then open any invoice to see the result. The
        heading and the text at the bottom are samples: ask your accountant which wording the law
        requires.
      </p>
      <SettingsForm
        store={session.storeFor(MODULE_ID)}
        actor={session.actor}
        def={LAYOUT_DEF}
        id={LAYOUT_ID}
        title="Invoice layout"
        editable={canEdit(session.access[MODULE_ID] ?? 'none')}
      />
    </section>
  );
}

/** The Invoices department: the list with balances, one printable invoice, and the layout. */
export function InvoicesPage({ session, tab, item }: PageProps) {
  const viewing = tab === 'view' && item;
  return (
    <DepartmentPage
      session={session}
      tab={tab}
      moduleId={MODULE_ID}
      title="Invoices"
      tabs={INVOICE_TABS}
      sections={NO_SECTIONS}
      detail={viewing ? <InvoiceView session={session} id={item} /> : undefined}
      renderTab={(current) =>
        current === 'layout' ? <LayoutTab session={session} /> : <InvoicesTab session={session} />
      }
    />
  );
}
