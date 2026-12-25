import type { ReactNode } from 'react';
import type { AccessLevel } from '../core/types';

export function Loading({ label }: { label: string }) {
  return (
    <p className="state" role="status">
      <span className="spinner" aria-hidden="true" /> {label}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="state state-empty">{children}</p>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Notice({ kind, children }: { kind: 'success' | 'error'; children: ReactNode }) {
  return (
    <p className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}

const ACCESS_LABELS: Record<AccessLevel, string> = {
  none: 'No access',
  read: 'Read only',
  edit: 'Can edit',
  admin: 'Admin',
};

export function AccessBadge({ level }: { level: AccessLevel }) {
  return <span className={`badge badge-${level}`}>{ACCESS_LABELS[level]}</span>;
}
