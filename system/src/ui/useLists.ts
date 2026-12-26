import { useCallback, useEffect, useState } from 'react';
import type { RecordStore, StoredRecord } from '../core/types';

export interface ListsState {
  status: 'loading' | 'ready' | 'error';
  lists: Record<string, StoredRecord[]>;
  error: string | null;
}

const START: ListsState = { status: 'loading', lists: {}, error: null };

/** Loads several lists of one department at once, for screens that combine them. */
export function useLists(store: RecordStore, names: readonly string[]) {
  const [state, setState] = useState<ListsState>(START);
  const key = names.join(',');

  const reload = useCallback(async () => {
    setState(START);
    const wanted = key ? key.split(',') : [];
    try {
      const loaded = await Promise.all(wanted.map((name) => store.list(name)));
      const lists: Record<string, StoredRecord[]> = {};
      wanted.forEach((name, index) => {
        lists[name] = loaded[index];
      });
      setState({ status: 'ready', lists, error: null });
    } catch (caught) {
      const error = caught instanceof Error ? caught.message : 'Could not load.';
      setState({ status: 'error', lists: {}, error });
    }
  }, [store, key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}
