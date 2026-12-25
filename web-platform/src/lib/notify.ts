import 'server-only'

type Mail = { to: string[]; subject: string; text: string }

const list = (v?: string) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const alertRecipients = {
  orders: () => list(process.env.ORDER_ALERT_EMAILS),
  lead: (owner: 'erbil-rep' | 'sulaymaniyah-rep' | 'owner') =>
    list(
      owner === 'erbil-rep'
        ? process.env.LEAD_EMAILS_ERBIL
        : owner === 'sulaymaniyah-rep'
          ? process.env.LEAD_EMAILS_SULAYMANIYAH
          : process.env.LEAD_EMAILS_OWNER,
    ),
}

/**
 * Sends an alert email through Resend. Without RESEND_API_KEY (local and test),
 * the email is written to the server log instead. Never throws: a failed alert
 * must not lose the order or lead, which is already saved.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!key || !from || mail.to.length === 0) {
    console.info(`[mail:log-only] to=${mail.to.join(',') || '(none set)'} subject="${mail.subject}"\n${mail.text}`)
    return
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: mail.to, subject: mail.subject, text: mail.text }),
    })
    if (!res.ok) console.error(`[mail] Resend responded ${res.status}: ${await res.text()}`)
  } catch (err) {
    console.error('[mail] send failed', err)
  }
}
