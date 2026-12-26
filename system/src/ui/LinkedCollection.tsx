import { useCallback, useEffect, useMemo, useState } from 'react';
import { optionsFrom, withOptions, withoutLinks } from '../core/lookups';
import type { LabelOf } from '../core/lookups';
import type { Session } from '../core/session';
import type { CollectionDef, FieldOption } from '../core/types';
import { CollectionManager } from './CollectionManager';
import { ErrorState, Loading } from './States';
import type { SaveRules } from './useCollection';

/** Says which list a field chooses from, and how each choice is named. */
export interface Link {
  /** Another department's ID, when the list lives there. */
  moduleId?: string;
  collection: string;
  label: LabelOf;
}

export type Links = Record<string, Link>;

interface LinkState {
  status: 'loading' | 'ready' | 'error';
  options: Record<string, FieldOption[]>;
  /** Fields whose department this person cannot open. */
  missing: string[];
  error: string | null;
}

const START: LinkState = { status: 'loading', options: {}, missing: [], error: null };

/** Loads the choices of every linked field, each from its own department. */
export function useLinkOptions(session: Session, moduleId: string, links: Links) {
  const [state, setState] = useState<LinkState>(START);

  const reload = useCallback(async () => {
    setState(START);
    const options: Record<string, FieldOption[]> = {};
    const missing: string[] = [];
    try {
      await Promise.all(
        Object.entries(links).map(async ([key, link]) => {
          const source = link.moduleId ?? moduleId;
          if ((session.access[source] ?? 'none') === 'none') missing.push(key);
          else {
            const records = await session.storeFor(source).list(link.collection);
            options[key] = optionsFrom(records, link.label);
          }
        }),
      );
      setState({ status: 'ready', options, missing, error: null });
    } catch (caught) {
      const error = caught instanceof Error ? caught.message : 'Could not load.';
      setState({ ...START, status: 'error', error });
    }
  }, [session, moduleId, links]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload };
}

interface Props {
  session: Session;
  moduleId: string;
  def: CollectionDef;
  canEdit: boolean;
  /** Field key to the list it chooses from. Define it once, outside the component. */
  links: Links;
  rules?: SaveRules;
}

/** A collection screen whose fields can point at records of other lists. */
export function LinkedCollection({ session, moduleId, def, links, canEdit, rules }: Props) {
  const { status, options, missing, error, reload } = useLinkOptions(session, moduleId, links);
  const linked = useMemo(
    () => withoutLinks(withOptions(def, options), missing),
    [def, options, missing],
  );

  if (status === 'loading') return <Loading label={`Loading ${def.label.toLowerCase()}…`} />;
  if (status === 'error') {
    return <ErrorState message={error ?? 'Could not load.'} onRetry={() => void reload()} />;
  }
  return (
    <>
      {missing.length > 0 && (
        <p className="hint">
          You cannot open the department some fields choose from, so type the ID in those fields.
        </p>
      )}
      <CollectionManager
        moduleId={moduleId}
        def={linked}
        store={session.storeFor(moduleId)}
        actor={session.actor}
        canEdit={canEdit}
        rules={rules}
      />
    </>
  );
}
