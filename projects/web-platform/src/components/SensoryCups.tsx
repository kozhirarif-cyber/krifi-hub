import { useId } from 'react'

/** The catalogue's sensory profile: five small cups per attribute, filled in yellow. */
function Cup({ fill, delay }: { fill: number; delay: number }) {
  const id = `cup${useId().replace(/:/g, '')}`
  return (
    <svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true" className="overflow-visible">
      <defs>
        <clipPath id={id}>
          <rect x="0" y="0" width={30 * fill} height="24" style={{ transformBox: 'fill-box', transformOrigin: 'left', animation: `cup-fill .9s var(--ease) ${delay}ms both` }} />
        </clipPath>
      </defs>
      <path d="M3 5h18v6a9 9 0 0 1-18 0V5Z" fill="none" stroke="#e8c900" strokeWidth="1.6" />
      <path d="M21 7h2.5a3.5 3.5 0 0 1 0 7H20" fill="none" stroke="#e8c900" strokeWidth="1.6" />
      <g clipPath={`url(#${id})`}>
        <path d="M3 5h18v6a9 9 0 0 1-18 0V5Z" fill="var(--color-yellow)" />
        <path d="M21 7h2.5a3.5 3.5 0 0 1 0 7H20" fill="none" stroke="var(--color-yellow)" strokeWidth="1.6" />
      </g>
    </svg>
  )
}

export function SensoryCups({ label, value, index }: { label: string; value: number; index: number }) {
  return (
    <div className="grid gap-2">
      <div className="flex justify-between text-[14px] font-semibold">
        <span>{label}</span>
        <span className="num text-muted">{value}/5</span>
      </div>
      <div className="flex gap-1.5" role="img" aria-label={`${label}: ${value} / 5`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Cup key={i} fill={Math.max(0, Math.min(1, value - i))} delay={index * 180 + i * 90} />
        ))}
      </div>
      <style>{`@keyframes cup-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
    </div>
  )
}
