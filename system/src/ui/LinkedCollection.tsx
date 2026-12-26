import { useMemo } from 'react';
import { optionsFrom, withOptions } from '../core/lookups';
import type { LabelOf } from '../core/lookups';
import type { Actor, CollectionDef, FieldOption, RecordStore } from '../core/types';
import { CollectionManager } from './CollectionManager';
import { ErrorState, Loading } from './States';
import type { SaveCheck } from './useCollection';
import { useLists } from './useLists';

/** Says which list a field chooses from, and how each choice is named. */
export interface Link {
  collection: string;
  label: LabelOf;
}

interface Props {
  moduleId: string;
  def: CollectionDef;
  store: RecordStore;
  actor: Actor;
  canEdit: boolean;
  /** Field key to the list it chooses from. Define it once, outside the component. */
  links: Record<string, Link>;
  check?: SaveCheck;
}

/** A collection screen whose fields can point at records of other lists. */
export function LinkedCollection({ links, def, ...rest }: Props) {
  const names = useMemo(
    () => [...new Set(Object.values(links).map((link) => link.collection))],
    [links],
  );
  const { status, lists, error, reload } = useLists(rest.store, names);
  const linked = useMemo(() => {
    const options: Record<string, FieldOption[]> = {};
    for (const [key, link] of Object.entries(links)) {
      options[key] = optionsFrom(lists[link.collection] ?? [], link.label);
    }
    return withOptions(def, options);
  }, [def, links, lists]);

  if (status === 'loading') return <Loading label={`Loading ${def.label.toLowerCase()}…`} />;
  if (status === 'error') {
    return <ErrorState message={error ?? 'Could not load.'} onRetry={() => void reload()} />;
  }
  return <CollectionManager def={linked} {...rest} />;
}
