import { useState } from 'react';
import { DATA_OWNER } from '../../config';
import { ACCESS_DEF } from '../../core/access';
import { canEdit } from '../../core/auth';
import type { Session } from '../../core/session';
import { CollectionManager } from '../../ui/CollectionManager';
import { Empty } from '../../ui/States';
import { MODULES } from '../registry';
import { SharingPanel } from './SharingPanel';

interface PickerProps {
  value: string;
  options: { id: string; name: string }[];
  onChange(id: string): void;
}

export function DepartmentPicker({ value, options, onChange }: PickerProps) {
  return (
    <div className="field field-inline">
      <label htmlFor="department">Department</label>
      <select id="department" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((module) => (
          <option key={module.id} value={module.id}>
            {module.name}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The departments this person can open at all. */
export function openDepartments(session: Session) {
  return MODULES.filter((module) => (session.access[module.id] ?? 'none') !== 'none');
}

/**
 * Who may open one department and at which level. The list is saved inside
 * that department's own data repository, so it moves with the department.
 */
export function AccessTab({ session, editable }: { session: Session; editable: boolean }) {
  const departments = openDepartments(session);
  const [chosen, setChosen] = useState(departments[0]?.id ?? '');
  const level = session.access[chosen] ?? 'none';
  if (!chosen) return <Empty>You have no department to manage.</Empty>;

  return (
    <section aria-labelledby="access-title">
      <h2 id="access-title">Access</h2>
      <p className="hint">
        Two steps give a person access. First add them to the list with a level. Then send the
        GitHub invitation below; they accept it by email. The level controls what the screens allow.
        GitHub itself decides who can reach the data.
      </p>
      <DepartmentPicker value={chosen} options={departments} onChange={setChosen} />
      <CollectionManager
        key={chosen}
        moduleId={chosen}
        def={ACCESS_DEF}
        store={session.storeFor(chosen)}
        actor={session.actor}
        canEdit={editable && canEdit(level)}
        renderExtra={(records) => (
          <SharingPanel
            sharing={session.sharingFor(chosen)}
            records={records.map((stored) => stored.record)}
            owner={session.demo ? session.actor.login : DATA_OWNER}
            canManage={editable && level === 'admin'}
          />
        )}
      />
    </section>
  );
}
