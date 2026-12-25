import { canEdit } from '../core/auth';
import type { Session } from '../core/session';
import { findModule, SYSTEM_CHECK_DEF, SYSTEM_CHECK_MODULE } from '../modules/registry';
import { CollectionManager } from './CollectionManager';
import { AccessBadge, Empty } from './States';

/** Proves the foundation end to end with harmless test records. */
export function SystemCheck({ session }: { session: Session }) {
  const module = findModule(SYSTEM_CHECK_MODULE);
  const level = session.access[SYSTEM_CHECK_MODULE] ?? 'none';
  return (
    <main>
      <p className="eyebrow">Tool</p>
      <h1>System check</h1>
      <p className="intro">
        Test records only. Use this page to confirm that saving, the change log, export and import
        all work.
        {!session.demo && module && (
          <>
            {' '}
            Records are saved in the private repository <code>{module.repo}</code>.
          </>
        )}
      </p>
      <p>
        Your access: <AccessBadge level={level} />
      </p>
      {level === 'none' ? (
        <Empty>You need access to the Admin department to run the system check.</Empty>
      ) : (
        <CollectionManager
          moduleId={SYSTEM_CHECK_MODULE}
          def={SYSTEM_CHECK_DEF}
          store={session.storeFor(SYSTEM_CHECK_MODULE)}
          actor={session.actor}
          canEdit={canEdit(level)}
        />
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
