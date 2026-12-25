import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/**
 * Public pages are pre-rendered for speed. When staff change products, delivery zones
 * or contacts in the admin, refresh every page so visitors see the new prices at once.
 * Outside a Next.js request (e.g. `npm run seed`) there is nothing to refresh.
 */
function refresh() {
  try {
    revalidatePath('/', 'layout')
  } catch {
    /* not running inside Next.js */
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc }) => {
  refresh()
  return doc
}
export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  refresh()
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = ({ doc }) => {
  refresh()
  return doc
}
