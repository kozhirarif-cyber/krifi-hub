import type { Session } from '../../core/session';
import { SettingsForm } from '../../ui/SettingsForm';
import { SETTINGS_DEF, SETTINGS_ID } from './defs';

/** Company details used across departments, such as on invoices. One record, fully logged. */
export function SettingsTab({ session, editable }: { session: Session; editable: boolean }) {
  return (
    <section aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <p className="hint">Company details that other departments use, for example on invoices.</p>
      <SettingsForm
        store={session.storeFor('admin')}
        actor={session.actor}
        def={SETTINGS_DEF}
        id={SETTINGS_ID}
        title="Company settings"
        editable={editable}
      />
    </section>
  );
}
