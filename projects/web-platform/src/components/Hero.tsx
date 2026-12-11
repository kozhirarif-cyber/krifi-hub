'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger)

type Props = {
  locale: string
  eyebrow: string
  title: string
  lede: string
  ctaShop: string
  ctaBusiness: string
  scroll: string
}

/**
 * Cinematic Roast hero: a dark roastery scene with drifting embers and steam (canvas),
 * the yellow brush stroke painting in, and three bags that drift apart on scroll.
 * Real roast footage can replace the canvas later without changing the layout.
 */
export function Hero(p: Props) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  // Ambient embers and steam.
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = c.getContext('2d')
    if (!ctx) return
    let w = 0
    let h = 0
    let raf = 0
    let running = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const count = w < 640 ? 40 : 90
    const embers = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.8 + 0.4,
      s: Math.random() * 0.35 + 0.08,
      d: Math.random() * Math.PI * 2,
      hue: Math.random() < 0.7 ? '253,229,49' : '230,140,60',
    }))
    const steam = Array.from({ length: 7 }, (_, i) => ({ x: w * (0.5 + (i - 3) * 0.07), t: Math.random() * 1000 }))
    const mouse = { x: 0.5, y: 0.5 }
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth
      mouse.y = e.clientY / window.innerHeight
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', resize)
    const io = new IntersectionObserver(([e]) => {
      running = e.isIntersecting
      if (running && !reduce) raf = requestAnimationFrame(draw)
    })
    io.observe(c)

    function draw(time: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, w, h)
      // Warm glow that follows the pointer a little.
      const gx = w * (0.62 + (mouse.x - 0.5) * 0.08)
      const gy = h * (0.55 + (mouse.y - 0.5) * 0.06)
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.6)
      g.addColorStop(0, 'rgba(160,72,34,0.55)')
      g.addColorStop(0.45, 'rgba(70,30,18,0.35)')
      g.addColorStop(1, 'rgba(20,12,9,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      // Steam ribbons.
      ctx.lineWidth = 26
      ctx.lineCap = 'round'
      for (const s of steam) {
        ctx.beginPath()
        for (let y = h * 0.95; y > h * 0.1; y -= 14) {
          const k = (h - y) / h
          const x = s.x + Math.sin(y * 0.012 + time * 0.0006 + s.t) * 40 * k
          if (y === h * 0.95) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = 'rgba(255,240,220,0.018)'
        ctx.stroke()
      }

      for (const e of embers) {
        e.y -= e.s
        e.x += Math.sin(time * 0.0007 + e.d) * 0.25
        if (e.y < -10) {
          e.y = h + 10
          e.x = Math.random() * w
        }
        const flicker = 0.45 + Math.sin(time * 0.003 + e.d) * 0.35
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${e.hue},${flicker})`
        ctx.shadowBlur = 8
        ctx.shadowColor = `rgba(${e.hue},0.8)`
        ctx.fill()
      }
      ctx.shadowBlur = 0
      if (running && !reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Scroll choreography.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 } })
      tl.to('[data-bag="a"]', { yPercent: -28, xPercent: -10, rotate: -9 }, 0)
        .to('[data-bag="b"]', { yPercent: -12, scale: 1.04 }, 0)
        .to('[data-bag="c"]', { yPercent: -36, xPercent: 12, rotate: 8 }, 0)
        .to('[data-hero-brush]', { scaleX: 1.25, yPercent: 20, opacity: 0.6 }, 0)
        .to('[data-hero-copy]', { yPercent: -18, opacity: 0.2 }, 0)
      gsap.from('[data-bag]', { y: 80, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.5 })
      gsap.from('[data-hero-line]', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.1 })
    }, root)
    return () => ctx.revert()
  }, [])

  const lines = p.title.split(/(?<=,)\s/)
  return (
    <section ref={root} className="relative isolate overflow-hidden bg-espresso text-white flex items-center lg:min-h-[min(88svh,820px)]">
      <canvas ref={canvas} className="absolute inset-0 w-full h-full -z-10" aria-hidden="true" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_50%_120%,transparent_40%,rgba(0,0,0,.55))]" />

      <div className="wrap w-full grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-10 items-center pt-[88px] lg:pt-[120px] pb-20 lg:pb-24">
        <div data-hero-copy className="grid gap-6 relative z-10 order-2 lg:order-1">
          <p className="eyebrow text-yellow/90 flex items-center gap-3">
            <span className="flag" aria-hidden="true"><i /><i /></span>
            {p.eyebrow}
          </p>
          <h1 className="display text-[clamp(40px,5.4vw,84px)]">
            {lines.map((l, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span data-hero-line className="block">{l}</span>
              </span>
            ))}
          </h1>
          <p className="lede text-white/75">{p.lede}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/${p.locale}/coffee`} className="btn btn-yellow">
              {p.ctaShop} <span className="arrow" aria-hidden="true">→</span>
            </Link>
            <Link href={`/${p.locale}/business`} className="btn btn-ghost-light">
              {p.ctaBusiness}
            </Link>
          </div>
        </div>

        <div className="relative order-1 lg:order-2 h-[min(40svh,330px)] min-h-[250px] lg:h-[min(56svh,500px)] lg:min-h-[340px]" aria-hidden="true">
          <div data-hero-brush className="absolute inset-x-[-12%] top-[30%] h-[42%] origin-center">
            <Image src="/brand/brush_yellow_wide.svg" alt="" fill priority className="brush-reveal object-fill -rotate-[7deg]" />
          </div>
          <div data-bag="a" className="absolute start-[2%] bottom-[8%] w-[30%] aspect-[392/842]">
            <Image src="/products/extra-bar.png" alt="" fill sizes="20vw" className="object-contain drop-shadow-[0_40px_40px_rgba(0,0,0,.55)] -rotate-[6deg]" />
          </div>
          <div data-bag="b" className="absolute start-[33%] bottom-[2%] w-[36%] aspect-[392/848] z-10">
            <Image src="/products/super-bar.png" alt="" fill priority sizes="25vw" className="object-contain drop-shadow-[0_50px_50px_rgba(0,0,0,.6)]" />
          </div>
          <div data-bag="c" className="absolute end-[0%] bottom-[10%] w-[30%] aspect-[401/787]">
            <Image src="/products/eccellente.png" alt="" fill sizes="20vw" className="object-contain drop-shadow-[0_40px_40px_rgba(0,0,0,.55)] rotate-[6deg]" />
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 inset-x-0 wrap flex items-end justify-between pointer-events-none">
        <Image src="/brand/tagline-white.png" alt="Inconfondibile Eccellenza · Dal 1961" width={608} height={113} className="w-[180px] md:w-[240px] opacity-80 hidden sm:block" />
        <span className="eyebrow text-white/50 flex items-center gap-3 ms-auto">
          {p.scroll}
          <span className="block w-px h-10 bg-gradient-to-b from-white/60 to-transparent animate-pulse" />
        </span>
      </div>
    </section>
  )
}
