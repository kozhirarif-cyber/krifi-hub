import type { CollectionDef, FieldOption, RecordData, StoredRecord } from './types';

/**
 * Lets a field point at a record of another list, such as a product's
 * supplier. The other list's records become the choices of the field.
 */
export type LabelOf = (data: RecordData, id: string) => string;

/** Deleted records stay choosable so that old records remain valid, but are marked. */
export function optionsFrom(records: StoredRecord[], labelOf: LabelOf): FieldOption[] {
  return records
    .map(({ record }) => {
      const label = labelOf(record.data, record.id).trim() || record.id;
      return { value: record.id, label: record.deletedAt ? `${label} (deleted)` : label };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Returns a copy of the definition with the given fields' choices filled in. */
export function withOptions(
  def: CollectionDef,
  options: Record<string, FieldOption[]>,
): CollectionDef {
  return {
    ...def,
    fields: def.fields.map((field) =>
      options[field.key] ? { ...field, options: options[field.key] } : field,
    ),
  };
}

/**
 * For fields whose list cannot be opened (no access to that department):
 * the field becomes plain text, so the ID can still be typed by hand.
 */
export function withoutLinks(def: CollectionDef, keys: string[]): CollectionDef {
  return {
    ...def,
    fields: def.fields.map((field) =>
      keys.includes(field.key)
        ? { ...field, type: 'text', options: undefined, maxLength: 64 }
        : field,
    ),
  };
}
