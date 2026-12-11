import 'server-only'
import type { Locale } from '../config'
import en, { type Dictionary } from './en'
import ckb from './ckb'

const dictionaries: Record<Locale, Dictionary> = { en, ckb }
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale]
export type { Dictionary }
