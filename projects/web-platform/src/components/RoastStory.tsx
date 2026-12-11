'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

/** The five roasting steps. On wide screens the section pins and a bean "roasts" from green to dark brown as you scroll. */
export function RoastStory({ steps }: { steps: { t: string; d: string }[] }) {
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray<HTMLElement>('[data-step]', root.current)
      // Stack the steps on top of each other only while the pinned scene runs.
      const list = root.current?.querySelector<HTMLElement>('[data-steps]')
      list?.classList.add('lg:block', 'lg:min-h-[360px]')
      items.forEach((el) => el.classList.add('lg:absolute', 'lg:inset-0'))
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top top', end: `+=${items.length * 70}%`, scrub: 0.5, pin: true },
      })
      gsap.set(items.slice(1), { autoAlpha: 0, y: 40 })
      items.forEach((el, i) => {
        if (i === 0) return
        tl.to(items[i - 1], { autoAlpha: 0, y: -40, duration: 0.5 }, i)
        tl.to(el, { autoAlpha: 1, y: 0, duration: 0.5 }, i + 0.1)
      })
      tl.fromTo('[data-bean]', { '--roast': 0 }, { '--roast': 1, ease: 'none', duration: items.length }, 0)
      tl.fromTo('[data-progress]', { scaleY: 0 }, { scaleY: 1, ease: 'none', duration: items.length }, 0)
      return () => {
        list?.classList.remove('lg:block', 'lg:min-h-[360px]')
        items.forEach((el) => el.classList.remove('lg:absolute', 'lg:inset-0'))
      }
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={root} className="bg-roast text-white relative overflow-hidden">
      <div className="wrap grid lg:grid-cols-2 gap-12 items-center min-h-[100svh] py-24">
        <div className="relative h-[300px] lg:h-[520px] grid place-items-center" aria-hidden="true">
          <div
            data-bean
            className="w-[200px] lg:w-[320px] aspect-[3/4] rounded-[50%] relative shadow-[0_60px_80px_-30px_rgba(0,0,0,.7)]"
            style={{
              // --roast goes 0 (green bean) to 1 (dark roast).
              background:
                'radial-gradient(60% 50% at 35% 30%, rgb(255 255 255 / .18), transparent 60%), color-mix(in oklab, color-mix(in oklab, #8c9a5b, #7a3d1c calc(min(var(--roast, 1), .5) * 200%)), #2b140b calc(max(var(--roast, 1) - .5, 0) * 200%))',
              ['--roast' as string]: 1,
            }}
          >
            <svg viewBox="0 0 100 133" className="absolute inset-0 w-full h-full" aria-hidden="true">
              <path d="M50 14 C66 40 34 64 50 90 C60 106 52 118 50 120" fill="none" stroke="rgb(0 0 0 / .4)" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="absolute end-0 top-[10%] bottom-[10%] w-[3px] bg-white/10 hidden lg:block">
            <div data-progress className="absolute inset-0 bg-yellow origin-top" />
          </div>
        </div>
        <ol data-steps className="relative grid gap-12">
          {steps.map((s, i) => (
            <li key={s.t} data-step className="grid gap-4 content-center">
              <span className="display text-yellow text-[72px] lg:text-[120px] leading-none num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="display h-md">{s.t}</h3>
              <p className="lede text-white/75">{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
