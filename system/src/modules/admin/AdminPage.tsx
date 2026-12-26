import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import { CollectionManager } from '../../ui/CollectionManager';
import { AccessBadge, Empty } from '../../ui/States';
import { AccessTab } from './AccessTab';
import { ADMIN_TABS, USERS_DEF } from './defs';
import { LogTab } from './LogTab';
import { SettingsTab } from './SettingsTab';

const MODULE_ID = 'admin';

function Tabs({ current }: { current: string }) {
  return (
    <nav className="tabs" aria-label="Admin sections">
      {ADMIN_TABS.map((tab) => (
        <a
          key={tab.id}
          href={tab.id ? `#/admin/${tab.id}` : '#/admin'}
          aria-current={tab.id === current ? 'page' : undefined}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}

function UsersTab({ session, editable }: { session: Session; editable: boolean }) {
  return (
    <section aria-labelledby="users-title">
      <h2 id="users-title">Users</h2>
      <p className="hint">
        The staff directory. Each person is listed under their GitHub username, the name they sign
        in with. Adding someone here does not give access yet: do that on the Access tab.
      </p>
      <CollectionManager
        moduleId={MODULE_ID}
        def={USERS_DEF}
        store={session.storeFor(MODULE_ID)}
        actor={session.actor}
        canEdit={editable}
      />
    </section>
  );
}

function TabContent({ tab, session }: { tab: string; session: Session }) {
  const editable = canEdit(session.access[MODULE_ID] ?? 'none');
  if (tab === 'access') return <AccessTab session={session} editable={editable} />;
  if (tab === 'settings') return <SettingsTab session={session} editable={editable} />;
  if (tab === 'log') return <LogTab session={session} />;
  return <UsersTab session={session} editable={editable} />;
}

/** The Admin department: users, access per department, settings and the change log. */
export function AdminPage({ session, tab }: { session: Session; tab: string }) {
  const level = session.access[MODULE_ID] ?? 'none';
  const current = ADMIN_TABS.some((item) => item.id === tab) ? tab : '';
  return (
    <main>
      <p className="eyebrow">Department</p>
      <h1>Admin</h1>
      <p>
        Your access: <AccessBadge level={level} />
      </p>
      {level === 'none' ? (
        <Empty>You do not have access to this department. Ask the admin to invite you.</Empty>
      ) : (
        <>
          <Tabs current={current} />
          <TabContent tab={current} session={session} />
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
