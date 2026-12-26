import { useState } from 'react';
import type { FormEvent } from 'react';
import { HUB_URL, NEW_KEY_URL, SYSTEM_NAME } from '../config';
import { Notice } from './States';

interface Props {
  busy: boolean;
  error: string | null;
  onSignIn(token: string, remember: boolean): void;
  onDemo(): void;
}

function KeyHelp() {
  return (
    <details className="help">
      <summary>How do I get an access key?</summary>
      <ol>
        <li>
          Open{' '}
          <a href={NEW_KEY_URL} target="_blank" rel="noopener noreferrer">
            GitHub: new access key
          </a>{' '}
          and sign in to GitHub.
        </li>
        <li>Give it a name, such as “Krifi system”, and choose an expiry date.</li>
        <li>
          Under “Repository access”, choose “Only select repositories” and pick the data
          repositories you were given.
        </li>
        <li>Under “Permissions”, set “Contents” to “Read and write”.</li>
        <li>Only if you invite other people: also set “Administration” to “Read and write”.</li>
        <li>Create the key, copy it, and paste it here. Keep it secret, like a password.</li>
      </ol>
    </details>
  );
}

function DemoCard({ busy, onDemo }: Pick<Props, 'busy' | 'onDemo'>) {
  return (
    <section className="card card-quiet">
      <h2>Just looking?</h2>
      <p>
        The demo opens every screen with practice data. Nothing is saved, and it disappears when you
        close the tab.
      </p>
      <button type="button" className="button" onClick={onDemo} disabled={busy}>
        Try the demo
      </button>
    </section>
  );
}

export function SignIn({ busy, error, onSignIn, onDemo }: Props) {
  const [token, setToken] = useState('');
  const [remember, setRemember] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (token.trim()) onSignIn(token.trim(), remember);
  }

  return (
    <main className="narrow">
      <p className="eyebrow">Private area</p>
      <h1>{SYSTEM_NAME}</h1>
      <p className="intro">
        Sign in with your GitHub access key to open the departments you have access to.
      </p>
      <form className="card" onSubmit={submit}>
        <label htmlFor="access-key">GitHub access key</label>
        <input
          id="access-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={token}
          onChange={(event) => setToken(event.target.value)}
          aria-describedby="key-note"
          required
        />
        <p id="key-note" className="hint">
          The key stays in this browser. It is sent only to GitHub.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Remember me on this device
        </label>
        {error && <Notice kind="error">{error}</Notice>}
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'}
        </button>
      </form>
      <KeyHelp />
      <DemoCard busy={busy} onDemo={onDemo} />
      <p className="hint">
        <a href={HUB_URL}>Back to the public hub</a>
      </p>
    </main>
  );
}
