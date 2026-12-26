import { useCallback, useEffect, useState } from 'react';
import { compareSharing } from '../../core/sharing';
import type { RepoSharing, SharingRow, SharingState, SharingStatus } from '../../core/sharing';
import type { RecordEnvelope } from '../../core/types';
import { Empty, ErrorState, Loading, Notice } from '../../ui/States';

interface Props {
  sharing: RepoSharing;
  records: RecordEnvelope[];
  owner: string;
  canManage: boolean;
}

const STATUS_TEXT: Record<SharingStatus, string> = {
  active: 'Has access',
  invited: 'Invited, waiting for them to accept',
  'not-invited': 'Not invited yet',
  unlisted: 'Shared on GitHub, but not on the list',
  'unlisted-invite': 'Invited on GitHub, but not on the list',
};

const LEVEL_TEXT: Record<string, string> = { read: 'Read only', edit: 'Can edit' };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/** Loads who the repository is shared with and runs one change at a time. */
function useSharing(sharing: RepoSharing) {
  const [data, setData] = useState<SharingState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      setData(await sharing.list());
    } catch (caught) {
      setData(null);
      setError(messageOf(caught));
    }
  }, [sharing]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const act = useCallback(
    async (work: () => Promise<void>, done: string) => {
      setBusy(true);
      setNotice(null);
      setActionError(null);
      try {
        await work();
        setNotice(done);
      } catch (caught) {
        setActionError(messageOf(caught));
      }
      await reload();
      setBusy(false);
    },
    [reload],
  );

  return { data, error, busy, notice, actionError, reload, act };
}

interface RowProps {
  row: SharingRow;
  busy: boolean;
  sharing: RepoSharing;
  act(work: () => Promise<void>, done: string): Promise<void>;
}

function RowAction({ row, busy, sharing, act }: RowProps) {
  const [confirming, setConfirming] = useState(false);
  const { login, invitationId } = row;
  const button = (label: string, onClick: () => void, danger = false) => (
    <button
      type="button"
      className={`button button-small${danger ? ' button-danger' : ''}`}
      disabled={busy}
      onClick={onClick}
    >
      {label}
      <span className="sr-only"> {login}</span>
    </button>
  );
  if (row.status === 'not-invited') {
    return button(
      'Send invitation',
      () => void act(() => sharing.invite(login), 'Invitation sent.'),
    );
  }
  if (invitationId !== null) {
    const cancel = () => sharing.cancelInvitation(invitationId);
    return button('Cancel invitation', () => void act(cancel, 'Invitation cancelled.'));
  }
  if (row.status !== 'unlisted') return null;
  if (!confirming) return button('Remove from GitHub', () => setConfirming(true), true);
  const remove = () => sharing.removeCollaborator(login);
  return (
    <span role="alertdialog" aria-label={`Remove ${login} from GitHub?`}>
      {button(
        'Yes, remove',
        () => void act(remove, `${login} can no longer reach the data.`),
        true,
      )}
      {button('Keep', () => setConfirming(false))}
    </span>
  );
}

function SharingTable({ rows, ...rest }: Omit<RowProps, 'row'> & { rows: SharingRow[] }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="GitHub sharing table">
      <table>
        <thead>
          <tr>
            <th scope="col">GitHub username</th>
            <th scope="col">Level on the list</th>
            <th scope="col">On GitHub</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.login}>
              <th scope="row">{row.login}</th>
              <td>{row.level ? (LEVEL_TEXT[row.level] ?? row.level) : 'Not on the list'}</td>
              <td>{STATUS_TEXT[row.status]}</td>
              <td className="cell-actions">
                <RowAction row={row} {...rest} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SharingBody({ sharing, records, owner }: Omit<Props, 'canManage'>) {
  const state = useSharing(sharing);
  if (state.error) return <ErrorState message={state.error} onRetry={() => void state.reload()} />;
  if (!state.data) return <Loading label="Checking GitHub…" />;
  const rows = compareSharing(records, state.data, owner);
  return (
    <>
      {state.notice && <Notice kind="success">{state.notice}</Notice>}
      {state.actionError && <Notice kind="error">{state.actionError}</Notice>}
      {rows.length === 0 ? (
        <Empty>Nobody else has access yet. Add a person to the list above first.</Empty>
      ) : (
        <SharingTable rows={rows} busy={state.busy} sharing={sharing} act={state.act} />
      )}
    </>
  );
}

/**
 * Compares the access list with who GitHub really lets in, and lets the owner
 * send or cancel invitations and remove people who are no longer on the list.
 */
export function SharingPanel({ canManage, ...rest }: Props) {
  return (
    <section className="card" aria-labelledby="sharing-title">
      <h3 id="sharing-title">GitHub invitations</h3>
      <p className="hint">
        People reach this department’s data only after GitHub invites them and they accept. Your
        access key needs the “Administration” permission set to “Read and write” for this.
      </p>
      {canManage ? (
        <SharingBody {...rest} />
      ) : (
        <Empty>Only the owner of this department’s data can send invitations.</Empty>
      )}
    </section>
  );
}
