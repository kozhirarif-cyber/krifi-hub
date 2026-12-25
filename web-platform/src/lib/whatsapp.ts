/** Builds a wa.me click-to-chat link. `number` is digits only in international format. */
export function whatsappLink(number: string | null | undefined, text: string): string | null {
  const digits = (number ?? '').replace(/\D/g, '')
  if (digits.length < 8) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
