'use client'

import { useState } from 'react'
import { useCart } from './CartProvider'

export function AddToCart({
  slug,
  label,
  addedLabel,
  disabled,
  withQuantity,
  quantityLabel,
  className = 'btn btn-brown',
}: {
  slug: string
  label: string
  addedLabel: string
  disabled?: boolean
  withQuantity?: boolean
  quantityLabel?: string
  className?: string
}) {
  const { add } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {withQuantity && (
        <div className="flex items-center rounded-full border-2 border-line h-[52px]" role="group" aria-label={quantityLabel}>
          <button type="button" className="w-12 h-full text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">−</button>
          <output className="num w-8 text-center font-semibold" aria-live="polite">{qty}</output>
          <button type="button" className="w-12 h-full text-xl" onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label="+">+</button>
        </div>
      )}
      <button
        type="button"
        className={className}
        disabled={disabled}
        onClick={() => {
          add(slug, qty)
          setAdded(true)
          window.setTimeout(() => setAdded(false), 1800)
        }}
      >
        <span aria-live="polite">{added ? `✓ ${addedLabel}` : label}</span>
      </button>
    </div>
  )
}
