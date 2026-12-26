import { parseCsv, rowsToObjects, toCsv } from './csv';
import {
  cleanData,
  createRecord,
  diffData,
  idFromData,
  isRecordEnvelope,
  validateData,
} from './records';
import type { Actor, CollectionDef, RecordData, RecordEnvelope, StoredRecord } from './types';

export const EXPORT_FORMAT = 'krifi-system-export';
export const EXPORT_VERSION = 1;

/** A full backup of one module. Importing it restores exactly these records. */
export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  exportedBy: string;
  module: string;
  collections: Record<string, RecordEnvelope[]>;
}

export interface ImportPlan {
  add: RecordEnvelope[];
  update: { current: StoredRecord; next: RecordEnvelope }[];
  unchanged: number;
}

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}

export function buildExport(
  module: string,
  collections: Record<string, RecordEnvelope[]>,
  actor: Actor,
  now: Date,
): ExportFile {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: now.toISOString(),
    exportedBy: actor.login,
    module,
    collections,
  };
}

/** Reads a backup file and refuses anything that is not a valid export. */
export function parseExport(text: string): ExportFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ImportError(
      'This file is not valid JSON. Choose a backup exported from this system.',
    );
  }
  const file = parsed as Partial<ExportFile> | null;
  if (!file || file.format !== EXPORT_FORMAT) {
    throw new ImportError('This file is not a backup from this system.');
  }
  if (file.version !== EXPORT_VERSION) {
    throw new ImportError(
      `This backup uses version ${String(file.version)}, which is not supported.`,
    );
  }
  if (typeof file.collections !== 'object' || file.collections === null) {
    throw new ImportError('This backup has no data in it.');
  }
  for (const [name, records] of Object.entries(file.collections)) {
    if (!Array.isArray(records) || !records.every(isRecordEnvelope)) {
      throw new ImportError(`The "${name}" section of this backup is damaged.`);
    }
    if (records.some((record) => record.collection !== name)) {
      throw new ImportError(`The "${name}" section contains records from another section.`);
    }
  }
  return file as ExportFile;
}

function sameContent(a: RecordEnvelope, b: RecordEnvelope): boolean {
  return diffData(a.data, b.data).length === 0 && a.deletedAt === b.deletedAt;
}

function mergeImported(
  current: RecordEnvelope,
  incoming: RecordEnvelope,
  actor: Actor,
  now: Date,
): RecordEnvelope {
  return {
    ...current,
    data: incoming.data,
    deletedAt: incoming.deletedAt,
    deletedBy: incoming.deletedBy,
    version: current.version + 1,
    updatedAt: now.toISOString(),
    updatedBy: actor.login,
  };
}

/** Compares incoming records with what is stored and says what an import would do. */
export function planImport(
  existing: StoredRecord[],
  incoming: RecordEnvelope[],
  actor: Actor,
  now: Date,
): ImportPlan {
  const byId = new Map(existing.map((stored) => [stored.record.id, stored]));
  const plan: ImportPlan = { add: [], update: [], unchanged: 0 };
  for (const record of incoming) {
    const current = byId.get(record.id);
    if (!current) plan.add.push(record);
    else if (sameContent(current.record, record)) plan.unchanged += 1;
    else plan.update.push({ current, next: mergeImported(current.record, record, actor, now) });
  }
  return plan;
}

const CSV_EXTRA_COLUMNS = ['status', 'updatedAt', 'updatedBy'];

export function recordsToCsv(def: CollectionDef, records: RecordEnvelope[]): string {
  const columns = ['id', ...def.fields.map((field) => field.key), ...CSV_EXTRA_COLUMNS];
  const rows = records.map((record) => ({
    ...record.data,
    id: record.id,
    status: record.deletedAt ? 'deleted' : 'active',
    updatedAt: record.updatedAt,
    updatedBy: record.updatedBy,
  }));
  return toCsv(columns, rows);
}

function rowToData(def: CollectionDef, row: Record<string, string>): RecordData {
  const data: RecordData = {};
  for (const field of def.fields) {
    const raw = row[field.key] ?? '';
    if (field.type === 'number' && raw !== '') {
      const parsed = Number(raw);
      data[field.key] = Number.isNaN(parsed) ? raw : parsed;
    } else data[field.key] = raw;
  }
  return cleanData(def, data);
}

export interface CsvImportResult {
  plan: ImportPlan;
  errors: string[];
}

/**
 * Plans a spreadsheet import. Rows with a known id update that record, rows
 * without an id become new records, and invalid rows are reported, not saved.
 */
export function planCsvImport(
  def: CollectionDef,
  existing: StoredRecord[],
  csvText: string,
  actor: Actor,
  now: Date,
): CsvImportResult {
  const rows = rowsToObjects(parseCsv(csvText));
  const byId = new Map(existing.map((stored) => [stored.record.id, stored]));
  const incoming: RecordEnvelope[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    const data = rowToData(def, row);
    const problems = Object.values(validateData(def, data));
    const id = row.id || idFromData(def, data) || '';
    const current = id ? byId.get(id) : undefined;
    if (row.id && !current) problems.push(`ID ${row.id} does not exist.`);
    if (id && seen.has(id)) problems.push(`${id} appears more than once.`);
    if (id) seen.add(id);
    if (problems.length > 0) errors.push(`Row ${index + 2}: ${problems.join(' ')}`);
    else if (current) incoming.push({ ...current.record, data });
    else {
      const at = new Date(now.getTime() + index);
      incoming.push(createRecord(def, data, actor, at, idFromData(def, data)));
    }
  });
  return { plan: planImport(existing, incoming, actor, now), errors };
}
