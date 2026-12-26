import type { Session } from '../core/session';
import { Dashboard } from '../modules/dashboard/Dashboard';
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

const TOOLS = [
  {
    href: '#/reports',
    name: 'Reports',
    text: 'Sales added up by client, product or month, for any dates.',
  },
  {
    href: '#/backup',
    name: 'Backup and restore',
    text: 'Download everything in a department as one file, and bring it back.',
  },
  { href: '#/guide', name: 'User guide', text: 'How to use the system, one topic at a time.' },
  {
    href: '#/check',
    name: 'System check',
    text: 'Test records that prove saving, the change log, export and import work.',
  },
];

function ToolCard({ tool }: { tool: (typeof TOOLS)[number] }) {
  return (
    <article className="card gateway">
      <p className="eyebrow">Tool</p>
      <h2>{tool.name}</h2>
      <p>{tool.text}</p>
      <a className="link" href={tool.href}>
        Open {tool.name} <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}

export function Home({ session }: { session: Session }) {
  return (
    <main>
      <p className="eyebrow">Staff system</p>
      <h1>Welcome, {session.actor.name}.</h1>
      <Dashboard session={session} />
      <p className="intro">Choose a department. You see the access level you have for each one.</p>
      <section className="grid" aria-label="Departments">
        {MODULES.map((module) => (
          <ModuleCard key={module.id} module={module} session={session} />
        ))}
      </section>
      <section className="grid" aria-label="Tools">
        {TOOLS.map((tool) => (
          <ToolCard key={tool.href} tool={tool} />
        ))}
      </section>
    </main>
  );
}
