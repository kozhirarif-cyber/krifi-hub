/** Shared types for every module. Keep this file free of logic. */

export type AccessLevel = 'none' | 'read' | 'edit' | 'admin';

export interface Actor {
  login: string;
  name: string;
}

export type RecordData = Record<string, string | number | boolean | null>;

/** One saved item. Deleting sets deletedAt; the record itself is never erased. */
export interface RecordEnvelope {
  id: string;
  collection: string;
  data: RecordData;
  version: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  deletedAt: string | null;
  deletedBy: string | null;
}

/** A record plus the revision the storage handed out, used to detect clashes. */
export interface StoredRecord {
  record: RecordEnvelope;
  revision: string | null;
}

export type LogAction = 'create' | 'update' | 'delete' | 'restore' | 'import';

export interface FieldChange {
  field: string;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

export interface LogEntry {
  id: string;
  at: string;
  by: string;
  action: LogAction;
  collection: string;
  recordId: string;
  changes: FieldChange[];
}

export interface SaveRequest {
  record: RecordEnvelope;
  revision: string | null;
  action: LogAction;
  changes: FieldChange[];
}

/** Where records live. GitHub in real use, memory in the demo and in tests. */
export interface RecordStore {
  list(collection: string): Promise<StoredRecord[]>;
  save(request: SaveRequest): Promise<StoredRecord>;
  history(collection: string, recordId?: string): Promise<LogEntry[]>;
}

export type FieldType = 'text' | 'number' | 'date' | 'longtext';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  min?: number;
  maxLength?: number;
}

/** Describes one kind of record: its storage folder, ID prefix and form fields. */
export interface CollectionDef {
  name: string;
  label: string;
  idPrefix: string;
  fields: FieldDef[];
}

/** Raised when someone else saved the same record first. */
export class ConflictError extends Error {
  constructor(message = 'This record was changed by someone else. Reload and try again.') {
    super(message);
    this.name = 'ConflictError';
  }
}
