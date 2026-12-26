export interface TabDef {
  /** The first tab has an empty ID, so the department's own address opens it. */
  id: string;
  label: string;
}

interface Props {
  /** The department's address, such as "admin". */
  base: string;
  label: string;
  tabs: TabDef[];
  current: string;
}

/** The sections of one department, as links so each has its own address. */
export function Tabs({ base, label, tabs, current }: Props) {
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map((tab) => (
        <a
          key={tab.id}
          href={tab.id ? `#/${base}/${tab.id}` : `#/${base}`}
          aria-current={tab.id === current ? 'page' : undefined}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}

/** The tab an address asks for, or the first one when it is unknown. */
export function currentTab(tabs: TabDef[], wanted: string): string {
  return tabs.some((tab) => tab.id === wanted) ? wanted : '';
}
