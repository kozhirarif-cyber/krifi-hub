import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import {
  createRequest,
  duplicateMessage,
  deleteRequest,
  importRequests,
  restoreRequest,
  updateRequest,
} from '../core/actions';
import type { ImportPlan } from '../core/exchange';
import type {
  Actor,
  CollectionDef,
  LogEntry,
  RecordData,
  RecordEnvelope,
  RecordStore,
  SaveRequest,
  StoredRecord,
} from '../core/types';

interface Loaded {
  status: 'loading' | 'ready' | 'error';
  records: StoredRecord[];
  log: LogEntry[];
  error: string | null;
}

const EMPTY: Loaded = { status: 'loading', records: [], log: [], error: null };

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

function merge(records: StoredRecord[], saved: StoredRecord[]): StoredRecord[] {
  const byId = new Map(records.map((stored) => [stored.record.id, stored]));
  for (const stored of saved) byId.set(stored.record.id, stored);
  return [...byId.values()].sort((a, b) => b.record.createdAt.localeCompare(a.record.createdAt));
}

/** Loads the records and the change log of one collection. */
function useLoader(store: RecordStore, name: string) {
  const [loaded, setLoaded] = useState<Loaded>(EMPTY);

  const reload = useCallback(async () => {
    setLoaded((current) => ({ ...current, status: 'loading', error: null }));
    try {
      const [records, log] = await Promise.all([store.list(name), store.history(name)]);
      setLoaded({ status: 'ready', records: merge([], records), log, error: null });
    } catch (error) {
      setLoaded({ status: 'error', records: [], log: [], error: messageOf(error) });
    }
  }, [store, name]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { loaded, setLoaded, reload };
}

/** Runs save requests one by one and reports how far it got if one fails. */
function useSaver(store: RecordStore, name: string, setLoaded: Dispatch<SetStateAction<Loaded>>) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = useCallback(
    async (requests: SaveRequest[], done: string): Promise<boolean> => {
      setBusy(true);
      setNotice(null);
      setActionError(null);
      const saved: StoredRecord[] = [];
      let failure: string | null = null;
      try {
        for (const request of requests) saved.push(await store.save(request));
      } catch (error) {
        failure = messageOf(error);
      }
      const log = await store.history(name).catch(() => null);
      setLoaded((current) => ({
        ...current,
        records: merge(current.records, saved),
        log: log ?? current.log,
      }));
      if (failure) setActionError(`${failure} (${saved.length} of ${requests.length} saved.)`);
      else setNotice(done);
      setBusy(false);
      return failure === null;
    },
    [store, name, setLoaded],
  );

  /** Reports a problem found before anything was sent. */
  const fail = useCallback((message: string): Promise<boolean> => {
    setNotice(null);
    setActionError(message);
    return Promise.resolve(false);
  }, []);

  return { busy, notice, actionError, run, fail };
}

/** A department's own rule, run before a save. Returns the problem, or null when fine. */
export type SaveCheck = (
  data: RecordData,
  records: StoredRecord[],
  editingId: string | null,
) => string | null;

/** A department's own behaviour around saving one list. */
export interface SaveRules {
  /** Checked before each save. */
  check?: SaveCheck;
  /** Runs after a record was added. Returns a warning to show, or null. */
  afterCreate?(record: RecordEnvelope): Promise<string | null>;
}

/** Loads one collection and offers every action the screens need. */
export function useCollection(
  store: RecordStore,
  def: CollectionDef,
  actor: Actor,
  rules: SaveRules = {},
) {
  const { check, afterCreate } = rules;
  const { loaded, setLoaded, reload } = useLoader(store, def.name);
  const { run, fail, ...saving } = useSaver(store, def.name, setLoaded);
  const now = () => new Date();
  return {
    ...loaded,
    ...saving,
    reload,
    create: async (data: RecordData, id?: string) => {
      const problem =
        duplicateMessage(def, data, loaded.records) ?? check?.(data, loaded.records, null);
      if (problem) return fail(problem);
      const request = createRequest(def, data, actor, now(), id);
      if (!(await run([request], 'Record added.'))) return false;
      const warning = await afterCreate?.(request.record);
      if (warning) void fail(`The record was added, but: ${warning}`);
      return true;
    },
    update: (stored: StoredRecord, data: RecordData) => {
      const problem = check?.(data, loaded.records, stored.record.id);
      if (problem) return fail(problem);
      return run([updateRequest(def, stored, data, actor, now())], 'Record updated.');
    },
    remove: (stored: StoredRecord) =>
      run([deleteRequest(stored, actor, now())], 'Record deleted. It can be restored.'),
    restore: (stored: StoredRecord) =>
      run([restoreRequest(stored, actor, now())], 'Record restored.'),
    applyImport: (plan: ImportPlan) => run(importRequests(plan), 'Import finished.'),
  };
}

export type CollectionState = ReturnType<typeof useCollection>;
