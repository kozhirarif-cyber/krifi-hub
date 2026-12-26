import { importRequests } from './actions';
import { buildExport, ImportError, planImport } from './exchange';
import type { ExportFile, ImportPlan } from './exchange';
import type { Actor, RecordStore, StoredRecord } from './types';

/** A full backup of one department: every list in one file, and restoring from it. */

export type DepartmentLists = Record<string, StoredRecord[]>;

export async function readDepartment(
  store: RecordStore,
  collections: string[],
): Promise<DepartmentLists> {
  const loaded = await Promise.all(collections.map((name) => store.list(name)));
  const lists: DepartmentLists = {};
  collections.forEach((name, index) => {
    lists[name] = loaded[index];
  });
  return lists;
}

/** Everything in the department, deleted records included, so nothing is lost. */
export function departmentExport(
  moduleId: string,
  lists: DepartmentLists,
  actor: Actor,
  now: Date,
): ExportFile {
  const collections: ExportFile['collections'] = {};
  for (const [name, records] of Object.entries(lists)) {
    collections[name] = records.map((stored) => stored.record);
  }
  return buildExport(moduleId, collections, actor, now);
}

export interface RestoreStep {
  collection: string;
  plan: ImportPlan;
}

/**
 * Says what restoring a backup would do, list by list. A backup of another
 * department is refused, so data never lands in the wrong place.
 */
export function planRestore(
  moduleId: string,
  existing: DepartmentLists,
  file: ExportFile,
  actor: Actor,
  now: Date,
): RestoreStep[] {
  if (file.module !== moduleId) {
    throw new ImportError(
      `This backup belongs to the “${file.module}” department, not to this one.`,
    );
  }
  return Object.entries(file.collections).map(([collection, records]) => ({
    collection,
    plan: planImport(existing[collection] ?? [], records, actor, now),
  }));
}

export function restoreTotals(steps: RestoreStep[]) {
  return steps.reduce(
    (sum, { plan }) => ({
      add: sum.add + plan.add.length,
      update: sum.update + plan.update.length,
      unchanged: sum.unchanged + plan.unchanged,
    }),
    { add: 0, update: 0, unchanged: 0 },
  );
}

export interface RestoreResult {
  saved: number;
  total: number;
  error: string | null;
}

/** Saves the planned records one by one and reports how far it got if one fails. */
export async function applyRestore(
  store: RecordStore,
  steps: RestoreStep[],
): Promise<RestoreResult> {
  const requests = steps.flatMap((step) => importRequests(step.plan));
  let saved = 0;
  try {
    for (const request of requests) {
      await store.save(request);
      saved += 1;
    }
    return { saved, total: requests.length, error: null };
  } catch (caught) {
    const error = caught instanceof Error ? caught.message : 'Saving failed.';
    return { saved, total: requests.length, error };
  }
}
