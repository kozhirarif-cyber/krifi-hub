import { useCallback, useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { DATA_OWNER, HUB_URL } from './config';
import { createTokenStore } from './core/auth';
import { openDemoSession, openSession } from './core/session';
import type { Session } from './core/session';
import { AdminPage } from './modules/admin/AdminPage';
import { BackupPage } from './modules/backup/BackupPage';
import { ClientsPage } from './modules/clients/ClientsPage';
import { seedDemo } from './modules/demo/seed';
import { GuidePage } from './modules/guide/GuidePage';
import { InventoryPage } from './modules/inventory/InventoryPage';
import { InvoicesPage } from './modules/invoices/InvoicesPage';
import { ReportsPage } from './modules/reports/ReportsPage';
import { SalesPage } from './modules/sales/SalesPage';
import { findModule, MODULES } from './modules/registry';
import type { PageProps } from './ui/DepartmentPage';
import { Home } from './ui/Home';
import { ModulePage } from './ui/ModulePage';
import { SignIn } from './ui/SignIn';
import { Loading } from './ui/States';
import { SystemCheck } from './ui/SystemCheck';

const tokens = createTokenStore(window.localStorage, window.sessionStorage);

function currentRoute(): string {
  return window.location.hash.replace(/^#\/?/, '');
}

function useRoute(): string {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const onChange = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** Holds the sign-in state: restoring a remembered key, signing in, demo, sign out. */
function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(() => tokens.load() !== null);
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async (token: string, remember: boolean, save: boolean) => {
    setBusy(true);
    setError(null);
    try {
      setSession(await openSession(token, DATA_OWNER, MODULES));
      if (save) tokens.save(token, remember);
    } catch (caught) {
      tokens.clear();
      setError(caught instanceof Error ? caught.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const saved = tokens.load();
    if (saved) void signIn(saved, false, false);
  }, [signIn]);

  const signOut = useCallback(() => {
    tokens.clear();
    setSession(null);
  }, []);

  /** The demo starts with practice data, entered through the same steps staff use. */
  const startDemo = useCallback(async () => {
    setBusy(true);
    const demo = openDemoSession(MODULES);
    await seedDemo(demo).catch(() => undefined);
    setSession(demo);
    setBusy(false);
  }, []);

  return {
    session,
    busy,
    error,
    signIn,
    signOut,
    startDemo,
  };
}

/** Departments that have their own screens. The others show a "planned" page. */
const DEPARTMENT_SCREENS: Record<string, ComponentType<PageProps>> = {
  admin: AdminPage,
  inventory: InventoryPage,
  clients: ClientsPage,
  sales: SalesPage,
  invoices: InvoicesPage,
};

function Screen({ route, session }: { route: string; session: Session }) {
  if (route === 'check') return <SystemCheck session={session} />;
  if (route === 'reports') return <ReportsPage session={session} />;
  if (route === 'backup') return <BackupPage session={session} />;
  if (route === 'guide') return <GuidePage />;
  const [head, tab = '', item = ''] = route.split('/');
  const module = findModule(head);
  const Department = module ? DEPARTMENT_SCREENS[module.id] : undefined;
  if (Department) return <Department session={session} tab={tab} item={item} />;
  if (module) return <ModulePage module={module} session={session} />;
  return <Home session={session} />;
}

function TopBar({ session, onSignOut }: { session: Session; onSignOut(): void }) {
  return (
    <header className="topbar">
      <nav aria-label="Main">
        <a href="#/">Departments</a>
        <a href="#/guide">Guide</a>
        <a href={HUB_URL}>Public hub</a>
      </nav>
      <p>
        {session.demo ? 'Demo: nothing is saved' : `Signed in as ${session.actor.login}`}
        <button type="button" className="button button-small" onClick={onSignOut}>
          {session.demo ? 'Leave demo' : 'Sign out'}
        </button>
      </p>
    </header>
  );
}

export function App() {
  const route = useRoute();
  const { session, busy, error, signIn, signOut, startDemo } = useSession();

  if (!session && busy && !error) return <Loading label="Signing in…" />;
  if (!session) {
    return (
      <SignIn
        busy={busy}
        error={error}
        onSignIn={(token, remember) => void signIn(token, remember, true)}
        onDemo={() => void startDemo()}
      />
    );
  }
  return (
    <>
      <TopBar session={session} onSignOut={signOut} />
      <Screen route={route} session={session} />
    </>
  );
}
