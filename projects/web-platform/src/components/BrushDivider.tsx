import Image from 'next/image'

/** A torn yellow brush edge between a dark and a light section. */
export function BrushDivider({ from = 'var(--color-espresso)', color = 'yellow' }: { from?: string; color?: 'yellow' | 'brown' }) {
  return (
    <div aria-hidden="true" className="relative h-[90px] md:h-[140px] -mt-px overflow-hidden" style={{ background: `linear-gradient(${from} 50%, #fff 50%)` }}>
      <Image
        src={color === 'yellow' ? '/brand/brush_yellow_wide2.svg' : '/brand/brush_brown_wide.svg'}
        alt=""
        fill
        className="object-fill scale-x-110"
        data-reveal
      />
    </div>
  )
}
