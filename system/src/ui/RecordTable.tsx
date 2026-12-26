import { displayValue } from '../core/records';
import type { CollectionDef, StoredRecord } from '../core/types';

interface Props {
  def: CollectionDef;
  records: StoredRecord[];
  canEdit: boolean;
  busy: boolean;
  onEdit(stored: StoredRecord): void;
  onDelete(stored: StoredRecord): void;
  onRestore(stored: StoredRecord): void;
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

function RowActions({
  stored,
  busy,
  onEdit,
  onDelete,
  onRestore,
}: Omit<Props, 'def' | 'records' | 'canEdit'> & { stored: StoredRecord }) {
  if (stored.record.deletedAt) {
    return (
      <button
        type="button"
        className="button button-small"
        disabled={busy}
        onClick={() => onRestore(stored)}
      >
        Restore<span className="sr-only"> {stored.record.id}</span>
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        className="button button-small"
        disabled={busy}
        onClick={() => onEdit(stored)}
      >
        Edit<span className="sr-only"> {stored.record.id}</span>
      </button>
      <button
        type="button"
        className="button button-small button-danger"
        disabled={busy}
        onClick={() => onDelete(stored)}
      >
        Delete<span className="sr-only"> {stored.record.id}</span>
      </button>
    </>
  );
}

/** One row per record. Deleted records stay visible when asked for, marked as deleted. */
export function RecordTable({ def, records, canEdit, ...actions }: Props) {
  // A record named by one of its fields shows that field once, as the row heading.
  const idField = def.fields.find((field) => field.key === def.idField);
  const columns = def.fields.filter(
    (field) => field.type !== 'longtext' && field !== idField && !field.hideInTable,
  );
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={`${def.label} table`}>
      <table>
        <thead>
          <tr>
            <th scope="col">{idField?.label ?? 'ID'}</th>
            {columns.map((field) => (
              <th key={field.key} scope="col">
                {field.label}
              </th>
            ))}
            <th scope="col">Last change</th>
            {canEdit && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((stored) => (
            <tr
              key={stored.record.id}
              className={stored.record.deletedAt ? 'row-deleted' : undefined}
            >
              <th scope="row">
                {(idField && displayValue(idField, stored.record.data[idField.key])) ||
                  stored.record.id}
                {stored.record.deletedAt && <span className="badge badge-none"> Deleted</span>}
              </th>
              {columns.map((field) => (
                <td key={field.key}>{displayValue(field, stored.record.data[field.key])}</td>
              ))}
              <td>
                {formatWhen(stored.record.updatedAt)} by {stored.record.updatedBy}
              </td>
              {canEdit && (
                <td className="cell-actions">
                  <RowActions stored={stored} {...actions} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
