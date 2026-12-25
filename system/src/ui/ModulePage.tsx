import type { Session } from '../core/session';
import type { ModuleDef } from '../modules/registry';
import { AccessBadge, Empty } from './States';

/** Shown for departments whose screens arrive in a later phase. */
export function ModulePage({ module, session }: { module: ModuleDef; session: Session }) {
  const level = session.access[module.id] ?? 'none';
  return (
    <main>
      <p className="eyebrow">Department</p>
      <h1>{module.name}</h1>
      <p className="intro">{module.description}</p>
      <p>
        Your access: <AccessBadge level={level} />
      </p>
      {level === 'none' ? (
        <Empty>You do not have access to this department. Ask the admin to invite you.</Empty>
      ) : (
        <Empty>
          This department is planned for phase {module.phase}. Its data will be saved in the private
          repository <code>{module.repo}</code>.
        </Empty>
      )}
      <p>
        <a className="link" href="#/">
          <span aria-hidden="true">←</span> All departments
        </a>
      </p>
    </main>
  );
}
