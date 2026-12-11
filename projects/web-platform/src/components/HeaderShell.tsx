'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCart } from './cart/CartProvider'
import type { Locale } from '@/i18n/config'

type Props = {
  locale: Locale
  links: { href: string; label: string }[]
  labels: { cart: string; menu: string; close: string; banner: string; home: string }
}

/** Pages that open on a dark full-bleed scene get a transparent header until you scroll. */
const DARK_HEROES = ['', '/foggy-mug', '/story']

export function HeaderShell({ locale, links, labels }: Props) {
  const pathname = usePathname()
  const { count, ready } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const rest = pathname.replace(`/${locale}`, '')
  const overDark = DARK_HEROES.includes(rest) && !scrolled && !open
  const other = locale === 'en' ? 'ckb' : 'en'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // Close the mobile menu when the page changes (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setOpen(false)
  }
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
  }, [open])

  return (
    <>
      <div className="bg-yellow text-ink text-center text-[13px] font-semibold py-1.5 px-4 relative z-50">{labels.banner}</div>
      <header
        className={`sticky z-40 transition-colors duration-500 ${overDark ? 'bg-transparent text-white' : 'bg-white/90 text-ink backdrop-blur-md shadow-[0_1px_0_var(--color-line)]'}`}
        style={{ top: 'env(safe-area-inset-top, 0px)', marginBottom: DARK_HEROES.includes(rest) ? '-76px' : 0 }}
      >
        <div className="wrap flex items-center justify-between h-[76px] gap-6">
          <Link href={`/${locale}`} className="flex items-center gap-3 no-underline shrink-0" aria-label={labels.home}>
            <Image src="/brand/krifi-logo.png" alt="" width={52} height={52} priority className="w-[46px] h-[46px] md:w-[52px] md:h-[52px]" />
            <span className="hidden sm:block leading-none">
              <span className="block font-[family-name:var(--serif)] font-bold text-[19px] tracking-tight">Krifi Caffè</span>
              <span className={`block eyebrow mt-1 ${overDark ? 'text-white/70' : 'text-muted'}`}>Iraq</span>
            </span>
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex gap-8 text-[15px] font-medium">
              {links.map((l) => {
                const active = pathname.startsWith(l.href)
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? 'page' : undefined}
                      className={`no-underline relative py-2 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[3px] after:bg-yellow after:origin-left after:transition-transform after:duration-500 ${active ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'}`}
                    >
                      {l.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              href={`/${other}${rest}`}
              hrefLang={other}
              lang={other}
              className="no-underline text-[15px] font-semibold px-3 py-2 rounded-full hover:bg-black/5"
            >
              {other === 'ckb' ? 'کوردی' : 'English'}
            </Link>
            <Link href={`/${locale}/cart`} className="no-underline relative flex items-center gap-2 px-3 py-2 rounded-full hover:bg-black/5" aria-label={`${labels.cart} (${ready ? count : 0})`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" stroke="currentColor" strokeWidth="1.8" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              {ready && count > 0 && (
                <span className="num absolute -top-0.5 -end-0.5 min-w-5 h-5 px-1 rounded-full bg-yellow text-ink text-[12px] font-bold grid place-items-center">{count}</span>
              )}
            </Link>
            <button
              type="button"
              className="lg:hidden px-3 py-2 rounded-full font-semibold text-[15px] hover:bg-black/5"
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? labels.close : labels.menu}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-nav"
        hidden={!open}
        className="fixed inset-0 z-30 bg-espresso text-white pt-[120px] lg:hidden"
      >
        <nav className="wrap" aria-label="Mobile">
          <ul className="grid gap-2">
            {links.map((l, i) => (
              <li key={l.href} style={{ animation: `brush-in .7s var(--ease) ${i * 60}ms both` }}>
                <Link href={l.href} className="display text-[40px] no-underline block py-2 border-b border-white/10">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Image src="/brand/tagline-white.png" alt="Inconfondibile Eccellenza · Dal 1961" width={608} height={113} className="mt-12 w-[260px] opacity-90" />
        </nav>
      </div>
    </>
  )
}
