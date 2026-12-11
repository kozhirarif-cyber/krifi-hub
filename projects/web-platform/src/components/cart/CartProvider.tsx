'use client'

import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'

export type CartItem = { slug: string; quantity: number }
type Cart = {
  items: CartItem[]
  count: number
  add: (slug: string, quantity?: number) => void
  setQuantity: (slug: string, quantity: number) => void
  remove: (slug: string) => void
  clear: () => void
  ready: boolean
}

const KEY = 'krifi-cart-v1'
const EMPTY: CartItem[] = []

/**
 * Browser-only cart kept in localStorage and shared across tabs.
 * Prices are never stored here; they are re-checked on the server at checkout.
 */
const store = (() => {
  let items: CartItem[] | null = null
  const listeners = new Set<() => void>()
  const read = (): CartItem[] => {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]') as CartItem[]
      return Array.isArray(parsed) ? parsed.filter((i) => typeof i.slug === 'string' && Number.isInteger(i.quantity) && i.quantity > 0) : []
    } catch {
      return []
    }
  }
  const emit = () => listeners.forEach((l) => l())
  return {
    get: () => (items ??= read()),
    set: (next: CartItem[]) => {
      items = next
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* storage unavailable: cart lasts for this page only */
      }
      emit()
    },
    subscribe: (l: () => void) => {
      listeners.add(l)
      const onStorage = (e: StorageEvent) => {
        if (e.key === KEY) {
          items = read()
          emit()
        }
      }
      window.addEventListener('storage', onStorage)
      return () => {
        listeners.delete(l)
        window.removeEventListener('storage', onStorage)
      }
    },
  }
})()

const clamp = (n: number) => Math.max(1, Math.min(50, Math.round(n)))
const actions = {
  add: (slug: string, quantity = 1) => {
    const prev = store.get()
    const found = prev.find((i) => i.slug === slug)
    store.set(found ? prev.map((i) => (i.slug === slug ? { ...i, quantity: clamp(i.quantity + quantity) } : i)) : [...prev, { slug, quantity: clamp(quantity) }])
  },
  setQuantity: (slug: string, quantity: number) => store.set(store.get().map((i) => (i.slug === slug ? { ...i, quantity: clamp(quantity) } : i))),
  remove: (slug: string) => store.set(store.get().filter((i) => i.slug !== slug)),
  clear: () => store.set([]),
}

const noop = () => () => {}
const CartContext = createContext<Cart | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(store.subscribe, store.get, () => EMPTY)
  const ready = useSyncExternalStore(noop, () => true, () => false)
  const value = useMemo(() => ({ items, count: items.reduce((s, i) => s + i.quantity, 0), ready, ...actions }), [items, ready])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): Cart {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
