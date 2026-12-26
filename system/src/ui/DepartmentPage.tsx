import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { canEdit } from '../core/auth';
import type { Session } from '../core/session';
import type { CollectionDef, RecordEnvelope } from '../core/types';
import { LinkedCollection } from './LinkedCollection';
import type { Links } from './LinkedCollection';
import { AccessBadge, Empty } from './States';
import { currentTab, Tabs } from './Tabs';
import type { TabDef } from './Tabs';
import type { SaveCheck } from './useCollection';

/** One list of a department, shown as a tab with the full add / change / log screen. */
export interface Section {
  def: CollectionDef;
  hint: string;
  links?: Links;
  check?: SaveCheck;
  /** A follow-up in another department, such as putting returned goods back in stock. */
  afterCreate?(session: Session, record: RecordEnvelope): Promise<string | null>;
}

/** What every department screen receives from the address bar. */
export interface PageProps {
  session: Session;
  tab: string;
  /** The third part of the address, such as an invoice number. */
  item?: string;
}

const NO_LINKS: Links = {};

interface Props {
  session: Session;
  tab: string;
  moduleId: string;
  title: string;
  tabs: TabDef[];
  /** Tab ID to the list it shows. */
  sections: Record<string, Section>;
  /** For tabs that are not a plain list, such as a calculated overview. */
  renderTab?(tab: string): ReactNode;
  /** Shown instead of the tabs, for a page about one record such as a printable invoice. */
  detail?: ReactNode;
}

function SectionTab({ section, label, ...rest }: { section: Section; label: string } & Shared) {
  const { session } = rest;
  const rules = useMemo(
    () => ({
      check: section.check,
      afterCreate: section.afterCreate
        ? (record: RecordEnvelope) => section.afterCreate!(session, record)
        : undefined,
    }),
    [section, session],
  );
  return (
    <section aria-labelledby="section-title">
      <h2 id="section-title">{label}</h2>
      <p className="hint">{section.hint}</p>
      <LinkedCollection
        key={section.def.name}
        def={section.def}
        links={section.links ?? NO_LINKS}
        rules={rules}
        {...rest}
      />
    </section>
  );
}

interface Shared {
  session: Session;
  moduleId: string;
  canEdit: boolean;
}

/** The frame every department shares: heading, access level, tabs and its lists. */
export function DepartmentPage(props: Props) {
  const { session, moduleId, tabs, sections } = props;
  const level = session.access[moduleId] ?? 'none';
  const current = currentTab(tabs, props.tab);
  const section = sections[current];
  const label = tabs.find((item) => item.id === current)?.label ?? '';
  const shared: Shared = { session, moduleId, canEdit: canEdit(level) };
  return (
    <main>
      <p className="eyebrow">Department</p>
      <h1>{props.title}</h1>
      <p>
        Your access: <AccessBadge level={level} />
      </p>
      {level === 'none' ? (
        <Empty>You do not have access to this department. Ask the admin to invite you.</Empty>
      ) : (
        (props.detail ?? (
          <>
            <Tabs base={moduleId} label={`${props.title} sections`} tabs={tabs} current={current} />
            {props.renderTab?.(current) ??
              (section && <SectionTab section={section} label={label} {...shared} />)}
          </>
        ))
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
