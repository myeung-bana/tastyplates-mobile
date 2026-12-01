import { tastyplatesFetch } from '@/lib/tastyplatesFetch'

/**
 * After a failed email sign-in: is this a Google-only account? (`users/check-sign-in-method`)
 * Anything other than a clear "google" — including network errors — falls back to the generic
 * "Email or password is incorrect".
 */
export async function isGoogleOnlyAccount(email: string): Promise<boolean> {
  try {
    const envelope = await tastyplatesFetch<{ method: 'google' | 'other' }>('users/check-sign-in-method', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    })
    return envelope.ok && envelope.data.method === 'google'
  } catch {
    return false
  }
}
