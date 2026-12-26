import type { Session } from '../core/session';
import { MODULES } from '../modules/registry';
import type { ModuleDef } from '../modules/registry';
import { AccessBadge } from './States';

function ModuleCard({ module, session }: { module: ModuleDef; session: Session }) {
  const level = session.access[module.id] ?? 'none';
  return (
    <article className="card gateway">
      <p className="eyebrow">Department</p>
      <h2>{module.name}</h2>
      <p>{module.description}</p>
      <AccessBadge level={level} />
      {level === 'none' ? (
        <p className="hint">Ask the admin for access.</p>
      ) : (
        <a className="link" href={`#/${module.id}`}>
          Open {module.name} <span aria-hidden="true">→</span>
        </a>
      )}
    </article>
  );
}

export function Home({ session }: { session: Session }) {
  return (
    <main>
      <p className="eyebrow">Staff system</p>
      <h1>Welcome, {session.actor.name}.</h1>
      <p className="intro">Choose a department. You see the access level you have for each one.</p>
      <section className="grid" aria-label="Departments">
        {MODULES.map((module) => (
          <ModuleCard key={module.id} module={module} session={session} />
        ))}
        <article className="card gateway">
          <p className="eyebrow">Tool</p>
          <h2>System check</h2>
          <p>
            Add, change, delete and restore a test record, see the change log, and try export and
            import.
          </p>
          <a className="link" href="#/check">
            Open System check <span aria-hidden="true">→</span>
          </a>
        </article>
      </section>
    </main>
  );
}
