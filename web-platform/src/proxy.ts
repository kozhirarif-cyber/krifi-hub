import { NextResponse, type NextRequest } from 'next/server'
import { defaultLocale, isLocale } from './i18n/config'

/** Sends visitors without a language in the URL to /en or /ckb. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const first = pathname.split('/')[1] ?? ''
  if (isLocale(first)) return NextResponse.next()

  const accept = request.headers.get('accept-language') ?? ''
  const preferred = /\b(ckb|ku)\b/i.test(accept) ? 'ckb' : defaultLocale
  const url = request.nextUrl.clone()
  url.pathname = `/${preferred}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(url)
}

export const config = {
  // Skip the admin, API, Next internals and any file with an extension.
  matcher: ['/((?!admin|api|_next|.*\\..*).*)'],
}
