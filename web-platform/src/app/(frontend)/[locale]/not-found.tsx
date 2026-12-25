import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="wrap py-32 grid gap-6 place-items-center text-center">
      <p className="display text-[120px] text-yellow [-webkit-text-stroke:2px_var(--color-brown)] leading-none">404</p>
      <h1 className="display h-md text-brown">This page is not on the menu.</h1>
      <Link href="/" className="btn btn-brown">Back to the home page</Link>
    </section>
  )
}
