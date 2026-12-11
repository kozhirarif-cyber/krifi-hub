import { formatIQD } from '@/lib/format'

export function Price({ amount, locale, unit, className = '' }: { amount: number; locale: string; unit: string; className?: string }) {
  return (
    <span className={`num whitespace-nowrap ${className}`}>
      <span className="font-bold">{formatIQD(amount, locale)}</span> <span className="text-[0.62em] font-semibold tracking-wider uppercase opacity-70">{unit}</span>
    </span>
  )
}
