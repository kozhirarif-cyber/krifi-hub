import type { FieldOption } from './types';

/** Sample list of currencies. The accountant confirms which ones the company uses. */
const CODES = ['USD', 'EUR', 'IQD', 'TRY', 'AED', 'GBP'];

export const CURRENCY_OPTIONS: FieldOption[] = CODES.map((code) => ({ value: code, label: code }));
